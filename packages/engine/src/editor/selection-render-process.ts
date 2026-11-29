import {GameObject, Process, type ProcessConfig} from "../model/index.js";
import type {EditorContext} from "./editor-context.js";
import type {InstanceContext} from "../instance/index.js";
import {BoxCollider, CircleCollider, Collider} from "../stl/index.js";
import {WorldGraphics} from "../pixijs/index.js";

export class SelectionRenderProcess extends Process {
    editorCtx: EditorContext;
    graphics: WorldGraphics[] = [];
    constructor(processContext: ProcessConfig, config: { editorContext: EditorContext }) {
        super(processContext);
        this.editorCtx = config.editorContext;
    }
    update(ctx: InstanceContext) {
        this.destroyGraphics();
        for (const selected of this.editorCtx.selected) {
            const graphics = this.createGraphics(selected);
            if (graphics) this.graphics.push(graphics);
        }
        if (this.editorCtx.showScreenSize) {
            const graphics = new WorldGraphics();
            graphics.addRect({
                size: this.application.viewport.size,
                stroke: { color: "#ffffff" }
            });
            graphics.position = this.application.camera.position;
            this.application.add(graphics.container());
            this.graphics.push(graphics);
        }
    }
    createGraphics(gameObject: GameObject): WorldGraphics | null {
        const collider = gameObject.get(Collider);
        if (!collider) return null;
        const worldTransform = gameObject.worldTransform;
        const graphics = new WorldGraphics();
        const colliderWorldShape = collider.shape.worldShape(worldTransform);
        if (colliderWorldShape instanceof BoxCollider) {
            graphics.addRect({
                size: colliderWorldShape.dim,
                stroke: { color: "#00ff00" }
            });
        } else if (colliderWorldShape instanceof CircleCollider) {
            graphics.addCircle({
                radius: colliderWorldShape.radius,
                stroke: { color: "#ff0000" }
            });
        }
        this.application.add(graphics.container());
        graphics.position = worldTransform.worldPosition;
        graphics.rotation = colliderWorldShape instanceof BoxCollider
            ? colliderWorldShape.rotation
            : worldTransform.worldRotation;
        return graphics;
    }
    destroyGraphics() {
        for (const graphics of this.graphics) graphics.destroy();
        this.graphics = [];
    }
}
