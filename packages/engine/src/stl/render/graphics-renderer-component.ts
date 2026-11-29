import {markModification} from "../../tracked.js";
import {Vector2} from "../../utils/vector2.js";
import {RendererComponent, type RendererConfig} from "./renderer-component.js";

export type Fill = {color: string, alpha?: number};
export type Stroke = {color: string, width?: number, alpha?: number};

export type CircleShape = {type: "circle", radius: number, offset?: Vector2, fill?: Fill, stroke?: Stroke};
export type RectShape = {type: "rect", size: Vector2, offset?: Vector2, fill?: Fill, stroke?: Stroke};
export type LineShape = {type: "line", from: Vector2, to: Vector2, stroke: Stroke};
export type PolygonShape = {type: "polygon", points: Vector2[], fill?: Fill, stroke?: Stroke};
export type Shape = CircleShape | RectShape | LineShape | PolygonShape;

// Rebuilds every point as a new Vector2: inputs may be plain {x, y} from a loaded scene, or the caller's own vectors.
function cloneShape(shape: Shape): Shape {
    const copy: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(shape)) {
        if (value === undefined) continue;
        if (Array.isArray(value)) copy[key] = value.map(point => Vector2.from(point));
        else if (value !== null && typeof value === "object" && ("x" in value || "_x" in value)) copy[key] = Vector2.from(value);
        else if (value !== null && typeof value === "object") copy[key] = {...value};
        else copy[key] = value;
    }
    return copy as Shape;
}

export class GraphicsRenderer extends RendererComponent {
    #shapes: Shape[];
    pixelSize: number | null;
    constructor(config: RendererConfig & {pixelSize?: number, shapes?: Shape[]} = {}) {
        super(config);
        this.#shapes = (config.shapes ?? []).map(cloneShape);
        this.pixelSize = config.pixelSize ?? null;
    }
    set shapes(shapes: readonly Shape[]) {
        markModification(this);
        this.#shapes = shapes.map(cloneShape);
    }
    get shapes(): readonly Shape[] {
        return this.#shapes;
    }
    add(shape: Shape) {
        this.#shapes.push(cloneShape(shape));
        markModification(this);
    }
    set(index: number, shape: Shape) {
        this.#shapes[index] = cloneShape(shape);
        markModification(this);
    }
    remove(index: number) {
        this.#shapes.splice(index, 1);
        markModification(this);
    }
    clear() {
        if (this.#shapes.length === 0) return;
        this.#shapes = [];
        markModification(this);
    }
}
