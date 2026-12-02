import { Registry } from "../model/index.js";
import {Camera, PixiApplication, PixiAssetManager} from "../pixijs/index.js";
import type { Process, ProcessConstructor } from "../model/index.js";
import { DefaultInstanceConfig, type InstanceConfig } from "./instance-config.js";
import type {InstanceSystems} from "./instance-systems.js";
import {DOMInput} from "../input/dom-input.js";
import type {InstanceContext} from "./instance-context.js";
import {FrameEventStore} from "../events.js";
import {FrameRequestStore} from "../requests.js";
import {Scene} from "../model/scene.js";
import {SceneManager} from "./scene-manager.js";
import {RafClock} from "./frame-clock.js";


export class Instance {
    #processes: Map<ProcessConstructor, Process>;
    config: InstanceConfig
    #systems: InstanceSystems;
    #registry: Registry;
    #sceneManager: SceneManager;
    #context: InstanceContext;
    constructor(
        config: InstanceConfig = DefaultInstanceConfig,
        systems: Partial<InstanceSystems> = {}
    ) {
        this.config = config;
        this.#registry = new Registry();
        const defaultScene = new Scene(this.#registry);
        this.#sceneManager = new SceneManager(defaultScene);
        this.#systems = {
            display: systems.display ?? new PixiApplication(),
            assetManager: systems.assetManager ?? new PixiAssetManager(),
            frameClock: systems.frameClock ?? new RafClock()
        };
        this.sceneManager.registerScene("default", defaultScene);
        this.#context = {
            dt: 0,
            rawDt: 0,
            scene: this.sceneManager.current,
            input: new DOMInput(),
            events: new FrameEventStore(),
            requests: new FrameRequestStore(),
            camera: new Camera()
        };

        this.#processes = new Map();
    }
    get registry() {
        return this.#registry;
    }
    get sceneManager() {
        return this.#sceneManager;
    }
    get context() {
        return this.#context;
    }
    get systems() {
        return this.#systems;
    }
    get processes() {
        return this.#processes;
    }
    async init(mount: HTMLElement) {
        const assetManager = this.#systems.assetManager;
        const application = this.#systems.display;
        const input = this.#context.input;

        await assetManager.load(this.config.assets);

        input.init(mount);

        await application.init(mount, {
            backgroundColor: this.config.backgroundColor,
            viewport: this.config.viewport,
        });
        // Don't run the first frame until the requested starting scene is live.
        await this.sceneManager.ready;
        this.systems.frameClock.start((dt) => this.step(dt));
    }
    step(dt: number) {
        this.#updateGlobal(dt);
        this.context.input.update();
        this.systems.display.render(this.context.camera);
    }
    registerProcess<T extends Process>(type: new (args: ConstructorParameters<typeof Process>[0]) => T): T;
    registerProcess<T extends Process, TConfig>(type: new (args: ConstructorParameters<typeof Process>[0], config: TConfig) => T,config: TConfig): T;
    registerProcess(type: any, config?: any) {
        const process = new type({
            systems: this.#systems,
            registry: this.#registry,
            sceneManager: this.#sceneManager,
        }, config);
        if (this.#processes.has(type)) {
            console.error(`Process ${type.name} already registered.`);
        }
        process.init();
        this.#processes.set(type, process);
    }
    #updateGlobal(dt: number) {
        if (this.#context.scene !== this.sceneManager.current) {
            this.#context.requests.clear();
        }
        this.#context = {
            ...this.#context,
            rawDt: dt,
            dt: dt*this.config.timeScale,
            scene: this.sceneManager.current,
        }

        // Before processes, so the first rendered frame reflects what init() set up.
        this.#initBehaviors(this.#context);
        this.#updateProcesses(this.#context);

        this.#context.requests.clear();
        this.#context.scene = this.sceneManager.current;

        this.#updateBehaviors(this.#context);
        this.#context.events.clear();
    }
    #updateProcesses(ctx: InstanceContext) {
        for (const process of this.processes.values()) {
            process.update(ctx);
            // A process (e.g. SceneTransferProcess) may have swapped and destroyed the scene.
            ctx.scene = this.sceneManager.current;
        }
    }
    #initBehaviors(ctx: InstanceContext) {
        for (const gameObject of ctx.scene.query([])) {
            for (const behavior of gameObject.behaviors) {
                behavior._initOnce(ctx);
            }
        }
    }
    #updateBehaviors(ctx: InstanceContext) {
        const gameObjects = this.#context.scene.query([]);
        for (const gameObject of gameObjects) {
            for (const behavior of gameObject.behaviors) {
                // Covers objects a process created earlier this frame (e.g. CreateProcess).
                behavior._initOnce(ctx);
                behavior.update(ctx);
            }
        }
    }

    createScene(name: string): Scene {
        const scene = new Scene(this.registry);
        this.sceneManager.registerScene(name, scene);
        return scene;
    }
}