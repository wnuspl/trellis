import {GameObject, Process, type ProcessConfig} from "../model/index.js";
import type {EditorContext} from "./editor-context.js";
import type {InstanceContext} from "../instance/index.js";
import {BoxWorldCollider, CircleWorldCollider, Collider} from "../stl/index.js";
import {WorldGraphics} from "../pixijs/index.js";
import {Vector2} from "../utils/index.js";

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
                size: new Vector2(0,0), //TODO
                stroke: { color: "#ffffff" }
            });
            graphics.position = ctx.camera.position;
            this.display.add(graphics);
            this.graphics.push(graphics);
        }
    }
    createGraphics(gameObject: GameObject): WorldGraphics | null {
        const collider = gameObject.get(Collider);
        if (!collider) return null;
        const worldTransform = gameObject.worldTransform;
        const graphics = new WorldGraphics();
        const worldCollider = collider.worldCollider(worldTransform);
        if (worldCollider instanceof BoxWorldCollider) {
            graphics.addRect({
                size: worldCollider.dim,
                stroke: { color: "#00ff00" }
            });
        } else if (worldCollider instanceof CircleWorldCollider) {
            graphics.addCircle({
                radius: worldCollider.radius,
                stroke: { color: "#ff0000" }
            });
        }
        this.display.add(graphics);
        graphics.position = worldTransform.worldPosition;
        graphics.rotation = worldCollider instanceof BoxWorldCollider
            ? worldCollider.rotation
            : worldTransform.worldRotation;
        return graphics;
    }
    destroyGraphics() {
        for (const graphics of this.graphics) graphics.destroy();
        this.graphics = [];
    }
}
