import type {InstanceSystems, SceneManager} from "../instance/index.js";
import type {Registry} from "./registry.js";
import type {InstanceContext} from "../instance/index.js";
import type {ReadonlyScene, Scene} from "./scene.js";
import type {InputSystem} from "../input/input-system.js";
import type {FrameEventStore, ReadonlyFrameEventStore} from "../events.js";
import type {FrameRequestStore, ReadonlyFrameRequestStore} from "../requests.js";
import type {Camera} from "../pixijs/camera.js";

export type ProcessConstructor<T extends Process = Process> =
    new (args: {systems: InstanceSystems, registry: Registry}) => T;

export type ProcessConfig = ConstructorParameters<typeof Process>[0];

export type ProcessContext = {
    dt: number;
    scene: Scene;
    input: InputSystem;
    events: FrameEventStore;
    requests: ReadonlyFrameRequestStore;
    camera: Camera;
}

export abstract class Process {
    #systems: InstanceSystems;
    #registry: Registry;
    #sceneManager: SceneManager;
    constructor({systems, registry, sceneManager}: {systems: InstanceSystems, registry: Registry, sceneManager: SceneManager}) {
        this.#systems = systems;
        this.#registry = registry;
        this.#sceneManager = sceneManager;
    }
    get assetManager() {
        return this.#systems.assetManager;
    }
    get display() {
        return this.#systems.display;
    }
    get sceneManager() {
        return this.#sceneManager;
    }
    get registry() {
        return this.#registry;
    }
    update(ctx: InstanceContext): void {}
    init(): void {}
}