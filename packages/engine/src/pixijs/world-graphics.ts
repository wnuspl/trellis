import {Graphics} from "pixi.js";
import {Vector2} from "../utils/index.js";
import {WorldObject} from "./world-object.js";

export type GraphicsFill = {color: string, alpha?: number};
export type GraphicsStroke = {color: string, width?: number, alpha?: number};

export class WorldGraphics extends WorldObject<Graphics> {
    #pixelSize: number | null = null;
    constructor() {
        super(new Graphics());
    }
    clear() {
        this.displayObject.clear();
    }
    addCircle({ radius, offset, fill, stroke }: { radius: number, offset?: Vector2, fill?: GraphicsFill, stroke?: GraphicsStroke }) {
        this.displayObject.circle(offset?.x ?? 0, -(offset?.y ?? 0), radius);
        this.#paint(fill, stroke);
    }
    addRect({ size, offset, fill, stroke }: { size: Vector2, offset?: Vector2, fill?: GraphicsFill, stroke?: GraphicsStroke }) {
        const x = offset?.x ?? 0;
        const y = -(offset?.y ?? 0);
        this.displayObject.rect(x - size.x/2, y - size.y/2, size.x, size.y);
        this.#paint(fill, stroke);
    }
    addLine({ from, to, stroke }: { from: Vector2, to: Vector2, stroke: GraphicsStroke }) {
        this.displayObject
            .moveTo(from.x, -from.y)
            .lineTo(to.x, -to.y);
        this.#paint(undefined, stroke);
    }
    addPolygon({ points, fill, stroke }: { points: Vector2[], fill?: GraphicsFill, stroke?: GraphicsStroke }) {
        if (points.length < 3) return;
        this.displayObject.poly(points.flatMap(point => [point.x, -point.y]), true);
        this.#paint(fill, stroke);
    }
    #paint(fill?: GraphicsFill, stroke?: GraphicsStroke) {
        if (fill) this.displayObject.fill({ color: fill.color, alpha: fill.alpha ?? 1 });
        if (stroke) this.displayObject.stroke({ width: stroke.width ?? 2, color: stroke.color, alpha: stroke.alpha ?? 1 });
    }
    set pixelSize(pixelSize: number | null) {
        if (pixelSize === this.#pixelSize) return;
        this.#pixelSize = pixelSize;
        if (pixelSize) this.displayObject.cacheAsTexture({ resolution: 1 / pixelSize, antialias: false, scaleMode: "nearest" });
        else this.displayObject.cacheAsTexture(false);
    }
    endDraw() {
        if (this.#pixelSize) this.displayObject.updateCacheTexture();
    }
}
