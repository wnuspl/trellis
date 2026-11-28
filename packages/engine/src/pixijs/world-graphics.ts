import {Graphics} from "pixi.js";
import {Vector2} from "../utils/index.js";
import {WorldObject} from "./world-object.js";

export class WorldGraphics extends WorldObject<Graphics> {
    constructor() {
        super(new Graphics());
    }
    get graphics() {
        return this.displayObject;
    }
    addCircleOutline({ radius, color }: { radius: number, color: string }) {
        this.displayObject
            .circle(0, 0, radius)
            .stroke({ width: 2, color});
    }
    addRectOutline({ dim, color }: { dim: Vector2, color: string }) {
        this.displayObject
            .rect(-dim.x/2, -dim.y/2, dim.x, dim.y)
            .stroke({ width: 2, color});
    }
}
