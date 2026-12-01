import {GameObject, Process} from "../../model/index.js";
import type {PhysicsContext} from "./physics-process.js";
import {Collider} from "./collider-component.js";
import type {BroadcastQueueReader} from "../../utils/queue.js";
import type {ChangeTracker} from "../../change-log.js";
import {PhysicsBody} from "./physics-body-component.js";
import type {ComponentChangeReader} from "../../model/component.js";
import {WorldTransform} from "../../core/world-transform.js";

export class BoundingHierarchyProcess extends Process {
    #gameObjectReader!: BroadcastQueueReader<ChangeTracker<GameObject>>;
    #worldTransformReader!: ComponentChangeReader<WorldTransform>
    init() {
        this.#gameObjectReader = this.registry.createGameObjectReader();
        this.#worldTransformReader = this.registry.createChangeReader(WorldTransform)!;
    }

    update(ctx: PhysicsContext) {
        for (const { data } of this.#gameObjectReader.drain()) {
            if (ctx.gameObjectNodeMap.has(data) && !data.isAlive()) {
                const node = ctx.gameObjectNodeMap.get(data)!;
                const tree = node.object?.static
                    ? ctx.staticBoundingHierarchy
                    : ctx.dynamicBoundingHierarchy;
                tree.remove(node);
                ctx.gameObjectNodeMap.delete(data);
            }
        }

        for (const gameObject of ctx.colliders) {
            const node = ctx.gameObjectNodeMap.get(gameObject);
            let isStatic;
            if (!node) {
                isStatic = !!gameObject.get(PhysicsBody)?.static;
                const tree = (isStatic) ? ctx.staticBoundingHierarchy : ctx.dynamicBoundingHierarchy;
                ctx.gameObjectNodeMap.set(
                    gameObject,
                    tree.insert(gameObject, isStatic)!
                );
                continue;
            } else {
                isStatic = node.object?.static;
            }

            if (isStatic) {
                if (node.object?.gameObject.worldTransform.modifiedSince(this.#worldTransformReader)) {
                    ctx.staticBoundingHierarchy.adjust(node);
                }
            } else {
                ctx.dynamicBoundingHierarchy.adjust(node);
            }
        }

        this.#worldTransformReader.drain();
    }
}