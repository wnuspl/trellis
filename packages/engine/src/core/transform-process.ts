import {Component, GameObject, Process, type Scene} from "../model/index.js";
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
        const dirty = new Set<GameObject>();
        for (const change of this.reader.drain()) {
            if (change.kind !== "removed") dirty.add(change.data.gameObject);
        }

        for (const go of dirty) {
            const parent = ctx.scene.getParent(go)
            let coveredByAncestor = false;
            for (let p = parent; p; p = ctx.scene.getParent(p)) {
                if (dirty.has(p)) {
                    coveredByAncestor = true;
                    break;
                }
            }
            if (coveredByAncestor) continue;

            TransformProcess.applyParentTransform(go.transform, go.worldTransform, parent?.worldTransform);
            this.recurseTransform(go.worldTransform, ctx.scene.getChildren(go), ctx);
        }
    }

    recurseTransform(worldTransform: WorldTransform, children: Set<GameObject>, ctx: InstanceContext): void {
        for (const child of children) {
            TransformProcess.applyParentTransform(child.transform, child.worldTransform, worldTransform);
            this.recurseTransform(child.worldTransform, ctx.scene.getChildren(child), ctx);
        }
    }

    static computeAll(scene: Scene) {
        const root = scene.root;
        if (!root) return;
        const visit = (go: GameObject, parent: WorldTransform | undefined) => {
            TransformProcess.applyParentTransform(go.transform, go.worldTransform, parent);
            for (const child of scene.getChildren(go)) visit(child, go.worldTransform);
        };
        visit(root, undefined);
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