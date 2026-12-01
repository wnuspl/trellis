import {Component, type ComponentConstructor, GameObject, Process, type ProcessConfig} from "../../model/index.js";
import {WorldObject} from "../../pixijs/index.js";
import type {InstanceContext} from "../../instance/index.js";
import { Transform } from "../../core/index.js";
import type {ComponentChangeReader} from "../../model/component.js";
import type {EditorContext} from "../../editor/editor-context.js";
import {WorldTransform} from "../../core/world-transform.js";
import type {BroadcastQueueReader} from "../../utils/queue.js";
import type {ChangeTracker} from "../../change-log.js";

export abstract class RenderProcess<C extends Component, W extends WorldObject> extends Process {
    #objectCache: Map<GameObject, W> = new Map();
    #reader!: ComponentChangeReader<C>;
    #gameObjectReader!: BroadcastQueueReader<ChangeTracker<GameObject>>;
    #transformReader!: ComponentChangeReader<WorldTransform>;
    protected abstract componentType: ComponentConstructor<C>;
    protected alwaysUpdate: boolean = false;

    init() {
        this.registry.registerComponent(this.componentType, WorldTransform);
        this.#reader = this.registry.createChangeReader(this.componentType)!;
        this.#gameObjectReader = this.registry.createGameObjectReader();
        this.#transformReader = this.registry.createChangeReader(WorldTransform)!;
    }

    update(ctx: InstanceContext) {
        for (const { data } of this.#gameObjectReader.drain()) {
            if (!data.isAlive()) this.destroy(data);
        }
        for (const { gameObject, component } of ctx.scene.queryComponent(this.componentType)) {
            let obj = this.#objectCache.get(gameObject);
            const created = !obj;
            if (!obj) {
                obj = this.render(gameObject, component);
                this.display.add(obj);
                this.#objectCache.set(gameObject, obj);
            }
            const componentChanged = created || this.alwaysUpdate
                || gameObject.get(this.componentType)!.modifiedSince(this.#reader);

            if (componentChanged) this.sync(gameObject, component, obj);
            if (componentChanged || gameObject.worldTransform.modifiedSince(this.#transformReader)) {
                obj.applyWorldTransform(gameObject.worldTransform);
                this.postTransform(gameObject, component, obj);
            }
        }

        while (this.#reader.next()) {}
        while (this.#transformReader.next()) {}
    }
    abstract render(gameObject: GameObject, component: C): W;
    abstract sync(gameObject: GameObject, component: C, object: W): void;
    postTransform(gameObject: GameObject, component: C, object: W) {}
    destroy(gameObject: GameObject): void {
        const object = this.#objectCache.get(gameObject);
        object?.destroy();
        this.#objectCache.delete(gameObject);
    }
}