import {Vector2} from "../utils/index.js";

export class Viewport {
    size: Vector2;
    mode: "fit" | "fit-integer" | "fill";
    pixelSize: number | null;
    constructor(size: Vector2, mode: "fit" | "fit-integer" | "fill", pixelSize: number | null = null) {
        this.size = size;
        this.mode = mode;
        this.pixelSize = pixelSize;
    }
    scale(displayWidth: number, displayHeight: number) {
        switch (this.mode) {
            case "fit": {
                const scaleX = displayWidth / this.size.x;
                const scaleY = displayHeight / this.size.y;
                return Math.min(scaleX, scaleY);
            }
            case "fit-integer": {
                const scaleX = displayWidth / this.size.x;
                const scaleY = displayHeight / this.size.y;
                const unit = (this.pixelSize ?? 1) * devicePixelRatio;
                const physical = Math.min(scaleX, scaleY) * unit;
                const snapped = physical >= 1 ? Math.floor(physical) : 1 / Math.ceil(1 / physical);
                return snapped / unit;
            }
            case "fill": {
                const scaleX = displayWidth / this.size.x;
                const scaleY = displayHeight / this.size.y;
                return Math.max(scaleX, scaleY);
            }
        }
    }
    resolution(baseScale: number) {
        if (this.mode !== "fit-integer" || this.pixelSize === null) return devicePixelRatio;
        return 1 / (baseScale * this.pixelSize);
    }
}
