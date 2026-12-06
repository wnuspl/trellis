import {RendererComponent, type RendererConfig} from "./renderer-component.js";
import {createShape, GraphicsShape, type Shape, type ShapeData, type ShapeMap, type ShapeOwner} from "./graphics-shapes.js";

export type ShapeInput = ShapeData | Shape;

/**
 * Draws a list of shapes. Keep the handle `add()` returns and change it in
 * place (`circle.radius = 4`, `circle.offset.x += 1`): only that shape is
 * redrawn, and moving its offset alone doesn't redraw anything.
 */
export class GraphicsRenderer extends RendererComponent implements ShapeOwner {
    #shapes: Shape[] = [];
    #pixelSize: number | null;
    constructor(config: RendererConfig & {pixelSize?: number | null, shapes?: readonly ShapeInput[]} = {}) {
        super(config);
        this.#pixelSize = config.pixelSize ?? null;
        for (const shape of config.shapes ?? []) this.#shapes.push(this.#adopt(shape));
    }

    /** @internal Called by a held shape when it changes. */
    _shapeChanged() {
        this.tracker.record();
    }

    get pixelSize(): number | null {
        return this.#pixelSize;
    }
    set pixelSize(pixelSize: number | null) {
        if (pixelSize === this.#pixelSize) return;
        this.#pixelSize = pixelSize;
        this.tracker?.record();
    }

    get shapes(): readonly Shape[] {
        return this.#shapes;
    }
    /**
     * Replaces the list. Shapes are matched by index: where the type is the
     * same, the existing shape is updated in place, so setting a similar list
     * every frame only redraws what differs.
     */
    set shapes(shapes: readonly ShapeInput[]) {
        let structural = false;
        for (let i = 0; i < shapes.length; i++) {
            const input = shapes[i]!;
            const current = this.#shapes[i];
            if (current === input) continue;
            if (current && current.type === input.type) {
                const data = input instanceof GraphicsShape ? input.toJSON() : input;
                (current as GraphicsShape).assign(data);
            } else {
                if (current) current._owner = null;
                this.#shapes[i] = this.#adopt(input);
                structural = true;
            }
        }
        if (this.#shapes.length > shapes.length) {
            for (let i = shapes.length; i < this.#shapes.length; i++) this.#shapes[i]!._owner = null;
            this.#shapes.length = shapes.length;
            structural = true;
        }
        if (structural) this.tracker?.record();
    }

    /** Adds a shape and returns the handle to edit it with. */
    add<D extends ShapeData>(shape: D): ShapeMap[D["type"]];
    add<S extends Shape>(shape: S): S;
    add(shape: ShapeInput): Shape {
        const adopted = this.#adopt(shape);
        this.#shapes.push(adopted);
        this.tracker?.record();
        return adopted;
    }
    get(index: number): Shape | undefined {
        return this.#shapes[index];
    }
    /** Updates the shape at `index` in place when the type matches, otherwise replaces it. */
    set(index: number, shape: ShapeInput): Shape {
        if (index < 0 || index >= this.#shapes.length) throw new RangeError(`No shape at index ${index}`);
        const current = this.#shapes[index]!;
        if (current === shape) return current;
        if (current.type === shape.type) {
            (current as GraphicsShape).assign(shape instanceof GraphicsShape ? shape.toJSON() : shape);
            return current;
        }
        current._owner = null;
        const adopted = this.#adopt(shape);
        this.#shapes[index] = adopted;
        this.tracker?.record();
        return adopted;
    }
    indexOf(shape: Shape): number {
        return this.#shapes.indexOf(shape);
    }
    /** Removes a shape by index or handle. The handle no longer draws anything. */
    remove(target: number | Shape) {
        const index = typeof target === "number" ? target : this.#shapes.indexOf(target);
        if (index < 0 || index >= this.#shapes.length) return;
        this.#shapes[index]!._owner = null;
        this.#shapes.splice(index, 1);
        this.tracker?.record();
    }
    clear() {
        if (this.#shapes.length === 0) return;
        for (const shape of this.#shapes) shape._owner = null;
        this.#shapes.length = 0;
        this.tracker?.record();
    }

    /** Takes a free handle as is; copies data, or a handle another renderer holds. */
    #adopt(input: ShapeInput): Shape {
        const shape = input instanceof GraphicsShape && input._owner === null
            ? input as Shape
            : createShape(input instanceof GraphicsShape ? input.toJSON() : input);
        shape._owner = this;
        return shape;
    }
}
