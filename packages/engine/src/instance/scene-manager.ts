import {Scene} from "../model/scene.js";
import {TransformProcess} from "../core/transform-process.js";

export class SceneManager {
    #availableScenes: Map<string, Scene> = new Map();
    #current: Scene;
    #buffer: Scene | null = null;
    #pending: Promise<void> = Promise.resolve();
    #requested: string | null = null;

    constructor(initial: Scene) {
        this.#current = initial.copy();
        this.#pending = this.#current.init()
            .then(() => TransformProcess.computeAll(this.#current));
    }
    get current(): Scene {
        return this.#current;
    }
    get ready(): Promise<void> {
        return this.#pending;
    }
    registerScene(alias: string, scene: Scene): void {
        this.#availableScenes.set(alias, scene);
    }
    setScene(alias: string) {
        const target = this.#availableScenes.get(alias);
        if (!target) throw new Error(`Cannot set scene '${alias}' (doesn't exist or wasn't registered)`);
        if (this.#requested && this.#requested === alias) return;
        this.#requested = alias;

        this.#buffer = target.copy();
        this.#pending = this.#load(this.#buffer);
        return this.#pending;
    }
    async #load(scene: Scene): Promise<void> {
        return scene.init()
            .then(() => {
                if (this.#buffer !== scene) {
                    scene.destroy();
                    return;
                }
                TransformProcess.computeAll(scene);
                this.#current.destroy();
                this.#current = scene;
            })
            .catch(error => {
                console.error(error);
                scene.destroy();
            })
            .finally(() => {
                if (this.#buffer === scene) {
                    this.#buffer = null;
                    this.#requested = null;
                }
            });
    }
}
