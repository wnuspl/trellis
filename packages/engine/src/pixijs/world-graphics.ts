import {Container, Graphics} from "pixi.js";
import {WorldObject} from "./world-object.js";

type XY = { readonly x: number, readonly y: number };
type FillView = { readonly color: string, readonly alpha: number };
type StrokeView = { readonly color: string, readonly width: number, readonly alpha: number };
type ShapeViewBase = { readonly drawVersion: number, readonly offsetVersion: number, readonly offset: XY };

/** What WorldGraphics reads from a shape. The shape classes in stl/render match it. */
export type GraphicsShapeView = ShapeViewBase & (
    | { readonly type: "circle", readonly radius: number, readonly fill: FillView | null, readonly stroke: StrokeView | null }
    | { readonly type: "rect", readonly size: XY, readonly fill: FillView | null, readonly stroke: StrokeView | null }
    | { readonly type: "line", readonly from: XY, readonly to: XY, readonly stroke: StrokeView }
    | { readonly type: "polygon", readonly points: readonly XY[], readonly fill: FillView | null, readonly stroke: StrokeView | null }
);

type Child = {
    readonly graphics: Graphics,
    drawVersion: number,
    offsetVersion: number,
    /** Pixi keeps a reference to polygon point arrays, so each child owns its own. */
    points: number[] | null,
};

/**
 * Draws a list of shapes, one Pixi Graphics per shape. `update()` redraws only
 * shapes whose drawVersion changed, and moves (without redrawing) shapes whose
 * offset changed.
 */
export class WorldGraphics extends WorldObject<Container> {
    #pixelSize: number | null = null;
    #children = new Map<GraphicsShapeView, Child>();
    #order: GraphicsShapeView[] = [];
    constructor() {
        super(new Container());
    }

    update(shapes: readonly GraphicsShapeView[]) {
        let changed = false;
        if (!this.#sameOrder(shapes)) {
            this.#reconcile(shapes);
            changed = true;
        }
        for (const shape of shapes) {
            const child = this.#children.get(shape)!;
            if (child.offsetVersion !== shape.offsetVersion) {
                child.graphics.position.set(shape.offset.x, -shape.offset.y);
                child.offsetVersion = shape.offsetVersion;
                changed = true;
            }
            if (child.drawVersion !== shape.drawVersion) {
                this.#draw(child, shape);
                child.drawVersion = shape.drawVersion;
                changed = true;
            }
        }
        if (changed && this.#pixelSize) this.displayObject.updateCacheTexture();
    }

    set pixelSize(pixelSize: number | null) {
        if (pixelSize === this.#pixelSize) return;
        this.#pixelSize = pixelSize;
        if (pixelSize) this.displayObject.cacheAsTexture({ resolution: 1 / pixelSize, antialias: false, scaleMode: "nearest" });
        else this.displayObject.cacheAsTexture(false);
    }

    destroy() {
        this.#children.clear();
        this.#order.length = 0;
        this.displayObject.destroy({ children: true });
    }

    #sameOrder(shapes: readonly GraphicsShapeView[]): boolean {
        if (shapes.length !== this.#order.length) return false;
        for (let i = 0; i < shapes.length; i++) if (shapes[i] !== this.#order[i]) return false;
        return true;
    }

    /** Keeps the Graphics of shapes still present, adds new ones, drops removed ones, fixes draw order. */
    #reconcile(shapes: readonly GraphicsShapeView[]) {
        const keep = new Set(shapes);
        for (const [shape, child] of this.#children) {
            if (keep.has(shape)) continue;
            child.graphics.destroy();
            this.#children.delete(shape);
        }
        for (let i = 0; i < shapes.length; i++) {
            const shape = shapes[i]!;
            let child = this.#children.get(shape);
            if (!child) {
                child = { graphics: new Graphics(), drawVersion: -1, offsetVersion: -1, points: null };
                this.#children.set(shape, child);
                this.displayObject.addChildAt(child.graphics, i);
            } else if (this.displayObject.getChildIndex(child.graphics) !== i) {
                this.displayObject.setChildIndex(child.graphics, i);
            }
        }
        this.#order.length = 0;
        this.#order.push(...shapes);
    }

    #draw(child: Child, shape: GraphicsShapeView) {
        const g = child.graphics;
        g.clear();
        switch (shape.type) {
            case "circle":
                g.circle(0, 0, shape.radius);
                paint(g, shape.fill, shape.stroke);
                break;
            case "rect":
                g.rect(-shape.size.x / 2, -shape.size.y / 2, shape.size.x, shape.size.y);
                paint(g, shape.fill, shape.stroke);
                break;
            case "line":
                g.moveTo(shape.from.x, -shape.from.y).lineTo(shape.to.x, -shape.to.y);
                paint(g, null, shape.stroke);
                break;
            case "polygon": {
                if (shape.points.length < 3) break;
                // The previous path was dropped by clear(), so its array is free to reuse.
                const points = child.points ??= [];
                points.length = 0;
                for (const p of shape.points) points.push(p.x, -p.y);
                g.poly(points, true);
                paint(g, shape.fill, shape.stroke);
                break;
            }
        }
    }
}

function paint(g: Graphics, fill: FillView | null, stroke: StrokeView | null) {
    if (fill) g.fill({ color: fill.color, alpha: fill.alpha });
    if (stroke) g.stroke({ width: stroke.width, color: stroke.color, alpha: stroke.alpha });
}
