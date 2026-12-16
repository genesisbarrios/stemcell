import { AudioEngine } from "./audioEngine";
import { callNative, onNative, base64ToBytes, uploadBuffer } from "./plugin";
import { FxParams, GranularParams, OscParams, SourceInfo } from "./types";

// Engine used inside the Stemcell plugin. The UI is unchanged: it calls the
// same methods as in the browser, but notes, grains, effects, preview and
// recording all run in the plugin's native engine, so the sound goes through
// the DAW. Decoding files and rendering the built-in sounds still happen here.

interface Frame {
  grains: number[];
  scans: number[];
  time: string; // base64 bytes, 1024 (0-255, 128 = silence)
  freq: string; // base64 bytes, 512
  inLevel: number;
}

export interface PluginState {
  granular: GranularParams;
  fx: FxParams;
  osc: OscParams | null;
  info: SourceInfo | null;
  buffer: AudioBuffer | null;
}

class FakeAnalyser {
  time: Uint8Array = new Uint8Array(1024).fill(128);
  freq: Uint8Array = new Uint8Array(512);
  fftSize = 2048;
  frequencyBinCount = 1024;
  getByteTimeDomainData(a: Uint8Array) {
    a.set(this.time.subarray(0, a.length));
  }
  getByteFrequencyData(a: Uint8Array) {
    a.set(this.freq.subarray(0, a.length));
  }
}

/** Stand-in for MediaRecorder: records the plugin's audio input instead of a mic. */
class InputRecorder {
  mimeType = "audio/wav";
  ondataavailable: ((e: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  state: "inactive" | "recording" = "inactive";
  start() {
    this.state = "recording";
    callNative("inputRecord", true);
  }
  async stop() {
    if (this.state !== "recording") return;
    this.state = "inactive";
    await callNative("inputRecord", false);
    if (!this.onstop) return;
    const blob = await (await fetch("/__input.wav")).blob();
    this.ondataavailable?.({ data: blob });
    this.onstop?.();
  }
}

const sameOsc = (a: OscParams | null) => (a ? JSON.stringify(a) : null);

export class PluginEngine extends AudioEngine {
  private held = new Map<number, number>();
  private levelFn: ((l: number) => void) | null = null;
  private recorder: InputRecorder | null = null;
  private fake = new FakeAnalyser();
  private wiredEvents = false;
  private recStart = 0;

  /** Host automation moved a knob: update the UI without echoing back. */
  onExternalParams: ((g: Partial<GranularParams>, f: Partial<FxParams>) => void) | null = null;

  async init() {
    if (!this.ctx) {
      // Only used to decode files and render sounds; never connected to speakers.
      const AC: typeof AudioContext =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.analyser = this.fake as unknown as AnalyserNode;
      this.workletReady = true;
    }
    if (!this.wiredEvents) {
      this.wiredEvents = true;
      onNative("frame", (p) => this.onFrame(p as Frame));
      onNative("params", (p) => {
        const { granular, fx } = p as { granular: Partial<GranularParams>; fx: Partial<FxParams> };
        Object.assign(this.params, granular);
        Object.assign(this.fx, fx);
        this.onExternalParams?.(granular, fx);
      });
    }
  }

  private onFrame(f: Frame) {
    this.fake.time = base64ToBytes(f.time);
    this.fake.freq = base64ToBytes(f.freq);
    if (this.onGrainFrame) {
      this.onGrainFrame({ positions: Float32Array.from(f.grains), scans: Float32Array.from(f.scans) });
    }
    this.levelFn?.(f.inLevel);
  }

  /** Restores what the plugin is holding (after the window was closed or the project reopened). */
  async restore(): Promise<PluginState> {
    await this.init();
    const s = await callNative<{
      granular: GranularParams;
      fx: FxParams;
      osc: string | null;
      info: string | null;
      hasSource: boolean;
    }>("getState");
    Object.assign(this.params, s.granular);
    Object.assign(this.fx, s.fx);
    this.osc = s.osc ? JSON.parse(s.osc) : null;
    let buffer: AudioBuffer | null = null;
    let info: SourceInfo | null = s.info ? JSON.parse(s.info) : null;
    if (s.hasSource) {
      try {
        const raw = await (await fetch("/__source.wav")).arrayBuffer();
        buffer = await this.ctx!.decodeAudioData(raw);
        info = info ?? { kind: "file", name: "source", duration: buffer.duration, channels: buffer.numberOfChannels };
      } catch {
        buffer = null;
      }
    }
    this.source = buffer;
    this.sourceInfo = buffer ? info : null;
    return { granular: { ...this.params }, fx: { ...this.fx }, osc: this.osc, info: this.sourceInfo, buffer };
  }

  setSource(buf: AudioBuffer, info: SourceInfo): SourceInfo {
    this.source = buf;
    this.sourceInfo = info;
    this.stopPreview();
    this.allNotesOff();
    uploadBuffer("source", buf, info).then(() => this.pushParams());
    return info;
  }

  pushParams() {
    for (const k in this.params) callNative("setParam", k, this.params[k as keyof GranularParams]);
    for (const k in this.fx) callNative("setParam", k, this.fx[k as keyof FxParams]);
    const direct = this.sourceInfo?.kind === "osc" && this.osc?.mode === "direct" ? this.osc : null;
    callNative("setOsc", sameOsc(this.osc), sameOsc(direct));
  }

  setParam<K extends keyof GranularParams>(key: K, v: number) {
    this.params[key] = v;
    callNative("setParam", key, v);
  }

  setFx<K extends keyof FxParams>(key: K, v: number) {
    this.fx[key] = v;
    callNative("setParam", key, v);
  }

  setDryLoop(on: boolean) {
    callNative("dry", on);
  }

  noteOn(midi: number, directOsc: OscParams | null = null) {
    if (!this.source) return;
    const n = this.held.get(midi) || 0;
    this.held.set(midi, n + 1);
    if (n > 0) return;
    callNative("noteOn", midi, directOsc && directOsc.mode === "direct" ? JSON.stringify(directOsc) : null);
  }

  noteOff(midi: number) {
    const n = (this.held.get(midi) || 0) - 1;
    if (n > 0) {
      this.held.set(midi, n);
      return;
    }
    this.held.delete(midi);
    callNative("noteOff", midi);
  }

  allNotesOff() {
    this.held.clear();
    callNative("allNotesOff");
  }

  preview(buffer?: AudioBuffer) {
    if (!buffer || buffer === this.source) {
      callNative("preview", "source");
      return;
    }
    uploadBuffer("preview", buffer, null).then(() => callNative("preview", "preview"));
  }

  stopPreview() {
    callNative("stopPreview");
  }

  async startMic(onLevel: (level: number) => void): Promise<MediaRecorder> {
    await this.init();
    this.levelFn = onLevel;
    callNative("inputMonitor", true);
    this.recorder = new InputRecorder();
    return this.recorder as unknown as MediaRecorder;
  }

  stopMic() {
    this.levelFn = null;
    callNative("inputMonitor", false);
    if (this.recorder?.state === "recording") {
      this.recorder.onstop = null;
      this.recorder.stop();
    }
    this.recorder = null;
  }

  startRecording() {
    this.recording = true;
    this.recStart = performance.now();
    callNative("outputRecord", true);
  }

  stopRecording(save: boolean) {
    if (!this.recording) return;
    this.recording = false;
    callNative("outputRecord", false).then(async () => {
      if (!save) return;
      const blob = await (await fetch("/__output.wav")).blob();
      this.onRecordStop?.(blob, (performance.now() - this.recStart) / 1000);
    });
  }

  /** Asks the plugin to save the last output recording with a file dialog. */
  saveRecording() {
    callNative("saveOutput");
  }

  /** Plays a recorded WAV through the plugin's output. */
  async playBlob(blob: Blob) {
    await this.init();
    const buf = await this.ctx!.decodeAudioData(await blob.arrayBuffer());
    this.preview(buf);
  }

  async resume() {}
}
