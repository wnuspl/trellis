import {Vector2, type Vector2Unserialized} from "../../utils/vector2.js";

/** A point as written in code ({x, y} or a Vector2) or in older scene files ({_x, _y}). */
export type Vector2Like = Vector2 | Vector2Unserialized | { _x: number, _y: number };

export type FillData = { color: string, alpha?: number };
export type StrokeData = { color: string, width?: number, alpha?: number };

export type CircleShapeData = { type: "circle", radius: number, offset?: Vector2Like, fill?: FillData | null, stroke?: StrokeData | null };
export type RectShapeData = { type: "rect", size: Vector2Like, offset?: Vector2Like, fill?: FillData | null, stroke?: StrokeData | null };
export type LineShapeData = { type: "line", from: Vector2Like, to: Vector2Like, offset?: Vector2Like, stroke: StrokeData };
export type PolygonShapeData = { type: "polygon", points: readonly Vector2Like[], offset?: Vector2Like, fill?: FillData | null, stroke?: StrokeData | null };
export type ShapeData = CircleShapeData | RectShapeData | LineShapeData | PolygonShapeData;

export type ShapeMap = { circle: CircleShape, rect: RectShape, line: LineShape, polygon: PolygonShape };
export type Shape = ShapeMap[keyof ShapeMap];

function readX(v: Vector2Like): number {
    return "x" in v ? v.x : v._x;
}
function readY(v: Vector2Like): number {
    return "y" in v ? v.y : v._y;
}

const ZERO: Vector2Unserialized = { x: 0, y: 0 };

/** A Vector2 that calls back when x or y actually changes, so shapes can be edited in place. */
export class ShapeVector2 extends Vector2 {
    readonly #onChange: () => void;
    constructor(x: number, y: number, onChange: () => void) {
        super(x, y);
        this.#onChange = onChange;
    }
    get x(): number {
        return this._x;
    }
    set x(value: number) {
        if (value === this._x) return;
        this._x = value;
        this.#onChange();
    }
    get y(): number {
        return this._y;
    }
    set y(value: number) {
        if (value === this._y) return;
        this._y = value;
        this.#onChange();
    }
    /** Copies x and y from `v`, calling back once at most. */
    copyFrom(v: Vector2Like) {
        const x = readX(v), y = readY(v);
        if (x === this._x && y === this._y) return;
        this._x = x;
        this._y = y;
        this.#onChange();
    }
}

export class ShapeFill {
    #color: string;
    #alpha: number;
    readonly #onChange: () => void;
    constructor(data: FillData, onChange: () => void) {
        this.#color = data.color;
        this.#alpha = data.alpha ?? 1;
        this.#onChange = onChange;
    }
    get color() { return this.#color; }
    set color(color: string) {
        if (color === this.#color) return;
        this.#color = color;
        this.#onChange();
    }
    get alpha() { return this.#alpha; }
    set alpha(alpha: number) {
        if (alpha === this.#alpha) return;
        this.#alpha = alpha;
        this.#onChange();
    }
    assign(data: FillData) {
        this.color = data.color;
        this.alpha = data.alpha ?? 1;
    }
    toJSON(): FillData {
        return { color: this.#color, alpha: this.#alpha };
    }
}

export class ShapeStroke {
    #color: string;
    #width: number;
    #alpha: number;
    readonly #onChange: () => void;
    constructor(data: StrokeData, onChange: () => void) {
        this.#color = data.color;
        this.#width = data.width ?? 2;
        this.#alpha = data.alpha ?? 1;
        this.#onChange = onChange;
    }
    get color() { return this.#color; }
    set color(color: string) {
        if (color === this.#color) return;
        this.#color = color;
        this.#onChange();
    }
    get width() { return this.#width; }
    set width(width: number) {
        if (width === this.#width) return;
        this.#width = width;
        this.#onChange();
    }
    get alpha() { return this.#alpha; }
    set alpha(alpha: number) {
        if (alpha === this.#alpha) return;
        this.#alpha = alpha;
        this.#onChange();
    }
    assign(data: StrokeData) {
        this.color = data.color;
        this.width = data.width ?? 2;
        this.alpha = data.alpha ?? 1;
    }
    toJSON(): StrokeData {
        return { color: this.#color, width: this.#width, alpha: this.#alpha };
    }
}

/** Whoever must hear about a change to a shape (a GraphicsRenderer). */
export interface ShapeOwner {
    _shapeChanged(): void;
}

/**
 * A shape you edit in place. Each change bumps a version so the renderer
 * redraws only the shapes that changed, and moving `offset` alone only
 * repositions the shape without redrawing it.
 */
export abstract class GraphicsShape<D extends ShapeData = ShapeData> {
    abstract readonly type: D["type"];
    /** Set by the GraphicsRenderer that holds this shape. */
    _owner: ShapeOwner | null = null;
    #drawVersion = 0;
    #offsetVersion = 0;
    readonly #offset: ShapeVector2;
    protected readonly _touchDraw = () => {
        this.#drawVersion++;
        this._owner?._shapeChanged();
    };
    readonly #touchOffset = () => {
        this.#offsetVersion++;
        this._owner?._shapeChanged();
    };

    protected constructor(offset: Vector2Like | undefined) {
        const o = offset ?? ZERO;
        this.#offset = new ShapeVector2(readX(o), readY(o), this.#touchOffset);
    }

    /** Bumped by any change that needs the shape redrawn (size, points, colors). */
    get drawVersion() { return this.#drawVersion; }
    /** Bumped when only the offset moves. */
    get offsetVersion() { return this.#offsetVersion; }

    get offset(): ShapeVector2 { return this.#offset; }
    set offset(offset: Vector2Like) { this.#offset.copyFrom(offset); }

    /** Copies `data` into this shape, recording only the fields that differ. */
    abstract assign(data: D): void;
    abstract toJSON(): D;
}

/** Shared fill/stroke handling for shapes where both are optional. */
abstract class PaintedShape<D extends CircleShapeData | RectShapeData | PolygonShapeData> extends GraphicsShape<D> {
    #fill: ShapeFill | null = null;
    #stroke: ShapeStroke | null = null;

    protected constructor(data: D) {
        super(data.offset);
        if (data.fill) this.#fill = new ShapeFill(data.fill, this._touchDraw);
        if (data.stroke) this.#stroke = new ShapeStroke(data.stroke, this._touchDraw);
    }
    get fill(): ShapeFill | null { return this.#fill; }
    set fill(fill: FillData | null | undefined) {
        if (!fill) {
            if (!this.#fill) return;
            this.#fill = null;
            this._touchDraw();
        } else if (this.#fill) {
            this.#fill.assign(fill);
        } else {
            this.#fill = new ShapeFill(fill, this._touchDraw);
            this._touchDraw();
        }
    }
    get stroke(): ShapeStroke | null { return this.#stroke; }
    set stroke(stroke: StrokeData | null | undefined) {
        if (!stroke) {
            if (!this.#stroke) return;
            this.#stroke = null;
            this._touchDraw();
        } else if (this.#stroke) {
            this.#stroke.assign(stroke);
        } else {
            this.#stroke = new ShapeStroke(stroke, this._touchDraw);
            this._touchDraw();
        }
    }
    protected assignPaint(data: D) {
        this.offset = data.offset ?? ZERO;
        this.fill = data.fill;
        this.stroke = data.stroke;
    }
    protected paintJSON(): { offset: Vector2Unserialized, fill?: FillData, stroke?: StrokeData } {
        const json: { offset: Vector2Unserialized, fill?: FillData, stroke?: StrokeData } = { offset: this.offset.toJSON() };
        if (this.#fill) json.fill = this.#fill.toJSON();
        if (this.#stroke) json.stroke = this.#stroke.toJSON();
        return json;
    }
}

export class CircleShape extends PaintedShape<CircleShapeData> {
    readonly type = "circle";
    #radius: number;
    constructor(data: Omit<CircleShapeData, "type">) {
        super(data as CircleShapeData);
        this.#radius = data.radius;
    }
    get radius() { return this.#radius; }
    set radius(radius: number) {
        if (radius === this.#radius) return;
        this.#radius = radius;
        this._touchDraw();
    }
    assign(data: CircleShapeData) {
        this.radius = data.radius;
        this.assignPaint(data);
    }
    toJSON(): CircleShapeData {
        return { type: "circle", radius: this.#radius, ...this.paintJSON() };
    }
}

export class RectShape extends PaintedShape<RectShapeData> {
    readonly type = "rect";
    readonly #size: ShapeVector2;
    constructor(data: Omit<RectShapeData, "type">) {
        super(data as RectShapeData);
        this.#size = new ShapeVector2(readX(data.size), readY(data.size), this._touchDraw);
    }
    get size(): ShapeVector2 { return this.#size; }
    set size(size: Vector2Like) { this.#size.copyFrom(size); }
    assign(data: RectShapeData) {
        this.size = data.size;
        this.assignPaint(data);
    }
    toJSON(): RectShapeData {
        return { type: "rect", size: this.#size.toJSON(), ...this.paintJSON() };
    }
}

export class PolygonShape extends PaintedShape<PolygonShapeData> {
    readonly type = "polygon";
    readonly #points: ShapeVector2[];
    constructor(data: Omit<PolygonShapeData, "type">) {
        super(data as PolygonShapeData);
        this.#points = data.points.map(p => new ShapeVector2(readX(p), readY(p), this._touchDraw));
    }
    /** Edit a point in place (`points[i].x = 3`); set `points` to add or remove some. */
    get points(): readonly ShapeVector2[] { return this.#points; }
    set points(points: readonly Vector2Like[]) {
        if (points === this.#points) return;
        const shared = Math.min(points.length, this.#points.length);
        for (let i = 0; i < shared; i++) this.#points[i]!.copyFrom(points[i]!);
        if (points.length === this.#points.length) return;
        for (let i = shared; i < points.length; i++) {
            const p = points[i]!;
            this.#points.push(new ShapeVector2(readX(p), readY(p), this._touchDraw));
        }
        this.#points.length = points.length;
        this._touchDraw();
    }
    assign(data: PolygonShapeData) {
        this.points = data.points;
        this.assignPaint(data);
    }
    toJSON(): PolygonShapeData {
        return { type: "polygon", points: this.#points.map(p => p.toJSON()), ...this.paintJSON() };
    }
}

export class LineShape extends GraphicsShape<LineShapeData> {
    readonly type = "line";
    readonly #from: ShapeVector2;
    readonly #to: ShapeVector2;
    readonly #stroke: ShapeStroke;
    constructor(data: Omit<LineShapeData, "type">) {
        super(data.offset);
        this.#from = new ShapeVector2(readX(data.from), readY(data.from), this._touchDraw);
        this.#to = new ShapeVector2(readX(data.to), readY(data.to), this._touchDraw);
        this.#stroke = new ShapeStroke(data.stroke, this._touchDraw);
    }
    get from(): ShapeVector2 { return this.#from; }
    set from(from: Vector2Like) { this.#from.copyFrom(from); }
    get to(): ShapeVector2 { return this.#to; }
    set to(to: Vector2Like) { this.#to.copyFrom(to); }
    get stroke(): ShapeStroke { return this.#stroke; }
    set stroke(stroke: StrokeData) { this.#stroke.assign(stroke); }
    assign(data: LineShapeData) {
        this.from = data.from;
        this.to = data.to;
        this.offset = data.offset ?? ZERO;
        this.stroke = data.stroke;
    }
    toJSON(): LineShapeData {
        return { type: "line", from: this.#from.toJSON(), to: this.#to.toJSON(), offset: this.offset.toJSON(), stroke: this.#stroke.toJSON() };
    }
}

export function createShape<D extends ShapeData>(data: D): ShapeMap[D["type"]];
export function createShape(data: ShapeData): Shape {
    switch (data.type) {
        case "circle": return new CircleShape(data);
        case "rect": return new RectShape(data);
        case "line": return new LineShape(data);
        case "polygon": return new PolygonShape(data);
        default: throw new Error(`Unknown shape type "${(data as { type: unknown }).type}"`);
    }
}
