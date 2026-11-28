import {Component, type ComponentConstructor, GameObject, Process} from "../../model/index.js";
import {WorldObject} from "../../pixijs/index.js";
import type {InstanceContext} from "../../instance/index.js";
import { Transform } from "../../core/index.js";

export abstract class RenderProcess<C extends Component, W extends WorldObject> extends Process {
    #objectCache: Map<GameObject, W> = new Map();
    protected abstract componentType: ComponentConstructor<C>;
    protected alwaysUpdate: boolean = false;

    update(ctx: InstanceContext) {
        for (const destroyedGameObject of ctx.changes.destroyedGameObjects) {
            this.destroy(destroyedGameObject);
        }
        const gameObjectList = ctx.scene.query([this.componentType]);
        for (const gameObject of gameObjectList) {
            if (!this.#objectCache.has(gameObject)) {
                const obj = this.render(gameObject);
                this.application.add(obj);
                this.#objectCache.set(gameObject, obj);
            } else {
                if (this.alwaysUpdate) {
                    this.sync(gameObject, this.#objectCache.get(gameObject)!);
                    continue;
                }
                const changes = ctx.changes.modifiedGameObjects.get(gameObject);
                if (changes && (changes.includes(this.componentType) || changes.includes(Transform))) {
                    this.sync(gameObject, this.#objectCache.get(gameObject)!);
                }
            }
        }
    }
    abstract render(gameObject: GameObject<C>): W;
    abstract sync(gameObject: GameObject<C>, object: W): void;
    destroy(gameObject: GameObject): void {
        const object = this.#objectCache.get(gameObject);
        object?.destroy();
        this.#objectCache.delete(gameObject);
    }
}