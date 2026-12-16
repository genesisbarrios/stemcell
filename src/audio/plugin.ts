// Bridge to the native Stemcell plugin (JUCE WebBrowserComponent).
// In the browser none of this is used: `isPlugin` is false.

type Listener = (payload: unknown) => void;

interface JuceBackend {
  addEventListener(id: string, fn: Listener): unknown;
  emitEvent(id: string, payload: unknown): void;
}

declare global {
  interface Window {
    __JUCE__?: { backend: JuceBackend };
  }
}

export const isPlugin = typeof window !== "undefined" && !!window.__JUCE__;

let nextId = 1;
const pending = new Map<number, (v: unknown) => void>();
let wired = false;

function backend(): JuceBackend {
  const b = window.__JUCE__!.backend;
  if (!wired) {
    wired = true;
    b.addEventListener("__juce__complete", (p) => {
      const { promiseId, result } = p as { promiseId: number; result: unknown };
      const done = pending.get(promiseId);
      if (done) {
        pending.delete(promiseId);
        done(result);
      }
    });
  }
  return b;
}

/** Calls a function registered with withNativeFunction() in the plugin. */
export function callNative<T = unknown>(name: string, ...params: unknown[]): Promise<T> {
  const b = backend();
  const id = nextId++;
  return new Promise<T>((resolve) => {
    pending.set(id, resolve as (v: unknown) => void);
    b.emitEvent("__juce__invoke", { name, params, resultId: id });
  });
}

/** Listens for events sent with emitEventIfBrowserIsVisible(). */
export function onNative(event: string, fn: Listener) {
  backend().addEventListener(event, fn);
}

// ---- binary helpers ----

export function floatsToBase64(f: Float32Array): string {
  const bytes = new Uint8Array(f.buffer, f.byteOffset, f.byteLength);
  let s = "";
  const STEP = 0x8000;
  for (let i = 0; i < bytes.length; i += STEP) {
    s += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + STEP)));
  }
  return btoa(s);
}

export function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** Sends an AudioBuffer to the plugin in chunks ("source" or "preview"). */
export async function uploadBuffer(slot: "source" | "preview", buf: AudioBuffer, info: unknown) {
  const channels = Math.min(2, buf.numberOfChannels);
  await callNative("uploadBegin", slot, buf.sampleRate, channels, buf.length);
  const CHUNK = 1 << 17; // samples per message
  for (let c = 0; c < channels; c++) {
    const data = buf.getChannelData(c);
    for (let off = 0; off < data.length; off += CHUNK) {
      const part = data.subarray(off, Math.min(data.length, off + CHUNK));
      await callNative("uploadChunk", slot, c, off, floatsToBase64(new Float32Array(part)));
    }
  }
  await callNative("uploadEnd", slot, JSON.stringify(info ?? null));
}
