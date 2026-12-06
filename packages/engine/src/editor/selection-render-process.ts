import {GameObject, Process, type ProcessConfig} from "../model/index.js";
import type {EditorContext} from "./editor-context.js";
import type {InstanceContext} from "../instance/index.js";
import {BoxWorldCollider, CircleWorldCollider, Collider} from "../stl/index.js";
import {CircleShape, RectShape} from "../stl/render/graphics-shapes.js";
import {WorldGraphics} from "../pixijs/index.js";
import {Vector2} from "../utils/index.js";

type Outline = { graphics: WorldGraphics, shape: RectShape | CircleShape, shapes: readonly [RectShape | CircleShape] };

export class SelectionRenderProcess extends Process {
    editorCtx: EditorContext;
    #outlines = new Map<GameObject, Outline>();
    #screen: { graphics: WorldGraphics, shapes: readonly [RectShape] } | null = null;
    constructor(processContext: ProcessConfig, config: { editorContext: EditorContext }) {
        super(processContext);
        this.editorCtx = config.editorContext;
    }
    update(ctx: InstanceContext) {
        const seen = new Set<GameObject>();
        for (const selected of this.editorCtx.selected) {
            if (this.#updateOutline(selected)) seen.add(selected);
        }
        for (const [gameObject, outline] of this.#outlines) {
            if (seen.has(gameObject)) continue;
            outline.graphics.destroy();
            this.#outlines.delete(gameObject);
        }

        if (this.editorCtx.showScreenSize) {
            if (!this.#screen) {
                const graphics = new WorldGraphics();
                const shape = new RectShape({
                    size: new Vector2(0, 0), //TODO
                    stroke: { color: "#ffffff" }
                });
                this.display.add(graphics);
                this.#screen = { graphics, shapes: [shape] };
            }
            this.#screen.graphics.update(this.#screen.shapes);
            this.#screen.graphics.position = ctx.camera.position;
        } else if (this.#screen) {
            this.#screen.graphics.destroy();
            this.#screen = null;
        }
    }
    /** Creates or updates the outline of one selected object. False if it has no collider. */
    #updateOutline(gameObject: GameObject): boolean {
        const collider = gameObject.get(Collider);
        if (!collider) return false;
        const worldTransform = gameObject.worldTransform;
        const worldCollider = collider.worldCollider(worldTransform);
        const isBox = worldCollider instanceof BoxWorldCollider;
        if (!isBox && !(worldCollider instanceof CircleWorldCollider)) return false;

        let outline = this.#outlines.get(gameObject);
        if (outline && (outline.shape instanceof RectShape) !== isBox) {
            outline.graphics.destroy();
            outline = undefined;
        }
        if (!outline) {
            const graphics = new WorldGraphics();
            const shape = isBox
                ? new RectShape({ size: worldCollider.dim, stroke: { color: "#00ff00" } })
                : new CircleShape({ radius: (worldCollider as CircleWorldCollider).radius, stroke: { color: "#ff0000" } });
            this.display.add(graphics);
            outline = { graphics, shape, shapes: [shape] };
            this.#outlines.set(gameObject, outline);
        } else if (outline.shape instanceof RectShape) {
            outline.shape.size = (worldCollider as BoxWorldCollider).dim;
        } else {
            outline.shape.radius = (worldCollider as CircleWorldCollider).radius;
        }

        outline.graphics.update(outline.shapes);
        outline.graphics.position = worldTransform.worldPosition;
        outline.graphics.rotation = isBox ? worldCollider.rotation : worldTransform.worldRotation;
        return true;
    }
}
