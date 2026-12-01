import type {InputSystem} from "../input/input-system.js";
import type {FrameEventStore} from "../events.js";
import {FrameRequestStore} from "../requests.js";
import type {Camera} from "../pixijs/camera.js";
import type {Scene} from "../model/scene.js";

export type InstanceContext = {
    dt: number;
    rawDt: number;
    scene: Scene;
    input: InputSystem;
    events: FrameEventStore;
    requests: FrameRequestStore;
    camera: Camera;
};