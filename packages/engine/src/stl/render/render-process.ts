import {Component, type ComponentConstructor, GameObject, Process, type ProcessConfig} from "../../model/index.js";
import {WorldObject} from "../../pixijs/index.js";
import type {InstanceContext} from "../../instance/index.js";
import { Transform } from "../../core/index.js";
import type {ComponentChangeReader} from "../../model/component.js";
import type {EditorContext} from "../../editor/editor-context.js";
import {WorldTransform} from "../../core/world-transform.js";

export abstract class RenderProcess<C extends Component, W extends WorldObject> extends Process {
    #objectCache: Map<C, W> = new Map();
    #reader!: ComponentChangeReader<C>;
    #transformReader!: ComponentChangeReader<WorldTransform>;
    protected abstract componentType: ComponentConstructor<C>;
    protected alwaysUpdate: boolean = false;

    init() {
        this.registry.registerComponent(this.componentType, WorldTransform);
        this.#reader = this.registry.createChangeReader(this.componentType)!;
        this.#transformReader = this.registry.createChangeReader(WorldTransform)!;
    }

    update(ctx: InstanceContext) {
        for (const { gameObject, component } of ctx.scene.queryComponent(this.componentType)) {
            let obj = this.#objectCache.get(component);
            const created = !obj;
            if (!obj) {
                obj = this.render(gameObject, component);
                this.display.add(obj);
                this.#objectCache.set(component, obj);
            }
            const componentChanged = created || this.alwaysUpdate
                || component.modifiedSince(this.#reader);

            if (componentChanged) this.sync(gameObject, component, obj);
            if (componentChanged || gameObject.worldTransform.modifiedSince(this.#transformReader)) {
                obj.applyWorldTransform(gameObject.worldTransform);
                this.postTransform(gameObject, component, obj);
            }
        }

        for (const change of this.#reader.drain()) {
            if (change.kind === "removed") this.destroy(change.data.component);
        }
        this.#transformReader.drain();
    }
    abstract render(gameObject: GameObject, component: C): W;
    abstract sync(gameObject: GameObject, component: C, object: W): void;
    postTransform(gameObject: GameObject, component: C, object: W) {}
    destroy(component: C): void {
        this.#objectCache.get(component)?.destroy();
        this.#objectCache.delete(component);
    }
}
