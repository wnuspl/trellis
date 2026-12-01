import type {Display} from "./display.js";
import type {FrameClock} from "./frame-clock.js";
import type {AssetManager} from "./asset-manager.js";

export type InstanceSystems = {
    assetManager: AssetManager;
    display: Display;
    frameClock: FrameClock;
}