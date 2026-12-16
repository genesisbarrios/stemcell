import { AudioEngine } from "./audioEngine";
import { PluginEngine } from "./pluginEngine";
import { isPlugin } from "./plugin";

export { AudioEngine } from "./audioEngine";
export type { GrainFrame } from "./audioEngine";

// In the browser: the Web Audio engine. Inside the Stemcell plugin: the same
// API, but sound is made by the plugin's native engine.
export const engine: AudioEngine = isPlugin ? new PluginEngine() : new AudioEngine();
