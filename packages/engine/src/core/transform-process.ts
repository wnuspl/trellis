import {Component, GameObject, Process} from "../model/index.js";
import type {InstanceContext} from "../instance/index.js";
import { Transform } from "./transform.js";
import {Vector2} from "../utils/index.js";
import {Queue} from "../utils/queue.js";
import type {ComponentChangeReader} from "../model/component.js";
import type {WorldTransform} from "./world-transform.js";



export class TransformProcess extends Process {
    reader!: ComponentChangeReader<Transform>;
    init() {
        this.reader = this.registry.createChangeReader(Transform)!;
    }

    update(ctx: InstanceContext) {
        const root = ctx.scene.root;
        if (!root) return;
        this.checkChildren(root, ctx);
    }

    checkChildren(node: GameObject, ctx: InstanceContext) {
        if (!this.reader) return;
        const queue = new Queue<GameObject>();
        queue.enqueue(node);

        while (!queue.isEmpty()) {
            const current = queue.dequeue()!;
            const children = ctx.scene.getChildren(current);
            if (current.transform.modifiedSince(this.reader) || ctx.changes.createdGameObjects.has(current)) {
                const parent = ctx.scene.getParent(current);
                TransformProcess.applyParentTransform(current.transform, current.worldTransform, parent?.worldTransform)
                this.recurseTransform(current.worldTransform, children, ctx);
            } else {
                for (const child of children) {
                    queue.enqueue(child);
                }
            }
        }

        while (this.reader.next()) {}
    }

    recurseTransform(worldTransform: WorldTransform, children: Set<GameObject>, ctx: InstanceContext): void {
        for (const child of children) {
            TransformProcess.applyParentTransform(child.transform, child.worldTransform, worldTransform);
            this.recurseTransform(child.worldTransform, ctx.scene.getChildren(child), ctx);
        }
    }

    static applyParentTransform(childTransform: Transform, childWorldTransform: WorldTransform, parentWorldTransform: WorldTransform | undefined) {
        // mainly fallback for root
        if (!parentWorldTransform) {
            childWorldTransform.worldPosition = childTransform.position.clone();
            childWorldTransform.worldScale = childTransform.scale.clone();
            childWorldTransform.worldRotation = childTransform.rotation;
            childWorldTransform.tracker.record();
            return;
        }
        const scaledChildPosition = new Vector2(
            childTransform.position.x * parentWorldTransform.worldScale.x,
            childTransform.position.y * parentWorldTransform.worldScale.y,
        );
        // Scale, then rotate with the parent. Positive rotation is clockwise on screen
        // (the renderer flips y), which is a negative math angle in y-up world space.
        childWorldTransform.worldPosition = parentWorldTransform.worldPosition.plus(
            scaledChildPosition.rotated(-parentWorldTransform.worldRotation)
        );
        childWorldTransform.worldRotation = parentWorldTransform.worldRotation + childTransform.rotation;
        childWorldTransform.worldScale = new Vector2(
            childTransform.scale.x * parentWorldTransform.worldScale.x,
            childTransform.scale.y * parentWorldTransform.worldScale.y,
        );

        childWorldTransform.tracker.record();
    }
}