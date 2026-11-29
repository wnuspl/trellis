import {Component, type ComponentConstructor, GameObject, Process, type ProcessConfig} from "../../model/index.js";
import {WorldObject} from "../../pixijs/index.js";
import type {InstanceContext} from "../../instance/index.js";
import { Transform } from "../../core/index.js";
import type {ComponentChangeReader} from "../../model/component.js";
import type {EditorContext} from "../../editor/editor-context.js";
import {WorldTransform} from "../../core/world-transform.js";

export abstract class RenderProcess<C extends Component, W extends WorldObject> extends Process {
    #objectCache: Map<GameObject, W> = new Map();
    #reader!: ComponentChangeReader<C>;
    #transformReader!: ComponentChangeReader<WorldTransform>;
    protected abstract componentType: ComponentConstructor<C>;
    protected alwaysUpdate: boolean = false;

    init() {
        console.log("INITIALIZING RENDER PROCESS FOR " + this.constructor.name);
        this.registry.registerComponent(this.componentType, WorldTransform);
        this.#reader = this.registry.createChangeReader(this.componentType)!;
        this.#transformReader = this.registry.createChangeReader(WorldTransform)!;
    }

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
            const componentChanged = created || this.alwaysUpdate
                || gameObject.get(this.componentType)!.modifiedSince(this.#reader);

            if (componentChanged) this.sync(gameObject, obj);
            if (componentChanged || gameObject.worldTransform.modifiedSince(this.#transformReader)) {
                obj.applyWorldTransform(gameObject.worldTransform);
                this.postTransform(gameObject, obj);
            }
        }

        while (this.#reader.next()) {}
        while (this.#transformReader.next()) {}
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