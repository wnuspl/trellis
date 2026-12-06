import type {Container} from "pixi.js";
import {Vector2} from "../utils/index.js";
import type {WorldTransform} from "../core/world-transform.js";

/**
 * Base for engine-owned wrappers around a Pixi display object.
 * Handles the world (y-up) to render (y-down) conversion shared by all of them.
 */
export abstract class WorldObject<T extends Container = Container> {
    protected readonly displayObject: T;
    protected constructor(displayObject: T) {
        this.displayObject = displayObject;
    }
    set position(position: Vector2) {
        this.displayObject.position.set(position.x, -position.y);
    }
    set rotation(rotation: number) {
        this.displayObject.rotation = rotation;
    }
    set scale(scale: Vector2) {
        this.displayObject.scale.set(scale.x, scale.y);
    }
    applyWorldTransform(transform: WorldTransform) {
        this.position = transform.worldPosition;
        this.rotation = transform.worldRotation;
        this.scale = transform.worldScale;
    }
    addAlpha(alpha: number) {
        this.displayObject.alpha = alpha;
    }
    destroy() {
        this.displayObject.destroy();
    }
    container(): T {
        return this.displayObject;
    }
}
