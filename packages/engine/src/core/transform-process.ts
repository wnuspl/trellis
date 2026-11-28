import {GameObject, Process} from "../model/index.js";
import type {InstanceContext} from "../instance/index.js";
import { Transform } from "./transform.js";
import {Vector2} from "../utils/index.js";
import {markModification} from "../tracked.js";

class Queue<T> {
    private items: T[] = [];

    // Add an item to the back of the queue
    enqueue(item: T): void {
        this.items.push(item);
    }

    enqueueSet(set: Set<T>): void {
        this.items.push(...set);
    }

    // Remove and return the item at the front (O(n) time complexity)
    dequeue(): T | undefined {
        return this.items.shift();
    }

    isEmpty(): boolean {
        return this.items.length === 0;
    }
}




export class TransformProcess extends Process {
    update(ctx: InstanceContext) {
        const root = ctx.scene.root;
        if (!root) return;
        this.checkChildren(root, ctx);
    }

    checkChildren(node: GameObject, ctx: InstanceContext) {
        const queue = new Queue<GameObject>();
        queue.enqueue(node);

        while (!queue.isEmpty()) {
            const current = queue.dequeue()!;
            const children = ctx.scene.getChildren(current);
            if (current.transform.modified || ctx.changes.createdGameObjects.has(current)) {
                const parent = ctx.scene.getParent(current);
                TransformProcess.applyParentTransform(current.transform, parent?.transform)
                this.recurseTransform(current.transform, children, ctx);
            } else {
                queue.enqueueSet(children);
            }
        }
    }

    recurseTransform(transform: Transform, children: Set<GameObject>, ctx: InstanceContext): void {
        for (const child of children) {
            TransformProcess.applyParentTransform(child.transform, transform);
            this.recurseTransform(child.transform, ctx.scene.getChildren(child), ctx);
        }
    }

    static applyParentTransform(childTransform: Transform, parentTransform: Transform | undefined) {
        // mainly fallback for root
        if (!parentTransform) {
            childTransform.worldPosition = childTransform.position.clone();
            childTransform.worldScale = childTransform.scale.clone();
            childTransform.worldRotation = childTransform.rotation;
            return;
        }
        const scaledChildPosition = new Vector2(
            childTransform.position.x * parentTransform.worldScale.x,
            childTransform.position.y * parentTransform.worldScale.y,
        );
        // Scale, then rotate with the parent. Positive rotation is clockwise on screen
        // (the renderer flips y), which is a negative math angle in y-up world space.
        childTransform.worldPosition = parentTransform.worldPosition.plus(
            scaledChildPosition.rotated(-parentTransform.worldRotation)
        );
        childTransform.worldRotation = parentTransform.worldRotation + childTransform.rotation;
        childTransform.worldScale = new Vector2(
            childTransform.scale.x * parentTransform.worldScale.x,
            childTransform.scale.y * parentTransform.worldScale.y,
        );

        markModification(childTransform);
    }
}