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
            let obj = this.#objectCache.get(gameObject);
            const created = !obj;
            if (!obj) {
                obj = this.render(gameObject);
                this.application.add(obj);
                this.#objectCache.set(gameObject, obj);
            }
            const componentChanged = created|| this.alwaysUpdate
                || !!ctx.changes.modifiedGameObjects.get(gameObject)?.includes(this.componentType);

            if (componentChanged) this.sync(gameObject, obj);
            if (componentChanged || gameObject.transform.modified) {
                obj.applyTransform(gameObject.transform);
                this.postTransform(gameObject, obj);
            }
        }
    }
    abstract render(gameObject: GameObject<C>): W;
    abstract sync(gameObject: GameObject<C>, object: W): void;
    postTransform(gameObject: GameObject<C>, object: W) {}
    destroy(gameObject: GameObject): void {
        const object = this.#objectCache.get(gameObject);
        object?.destroy();
        this.#objectCache.delete(gameObject);
    }
}