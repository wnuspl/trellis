import {Component} from "../../model/index.js";
import {Vector2} from "../../utils/index.js";
import {Transform} from "../../core/index.js";
import type {WorldTransform} from "../../core/world-transform.js";


export type AABB = {
    minX: number; minY: number;
    maxX: number; maxY: number;
};

export abstract class WorldCollider {
    declare private readonly __worldCollider: never;
    abstract fitAABB(): AABB;
}

export abstract class Collider<W extends WorldCollider = WorldCollider> extends Component {
    abstract worldCollider(worldTransform: WorldTransform): W;
}


export class CircleWorldCollider extends WorldCollider {
    radius: number;
    center: Vector2;
    constructor(radius: number, center: Vector2) {
        super();
        this.radius = radius;
        this.center = center;
    }
    fitAABB() {
        return {
            minX: this.center.x-this.radius,
            minY: this.center.y-this.radius,
            maxX: this.center.x+this.radius,
            maxY: this.center.y+this.radius,
        }
    }
}

export class CircleCollider extends Collider<CircleWorldCollider> {
    radius: number;
    constructor(radius: number) {
        super();
        this.radius = radius;
    }
    worldCollider(worldTransform: WorldTransform): CircleWorldCollider {
        const scaleFactor = Math.max(
            worldTransform.worldScale.x,
            worldTransform.worldScale.y,
        );
        return new CircleWorldCollider(this.radius*scaleFactor, worldTransform.worldPosition);
    }
}

/**
 * A rectangle centered on the object that rotates with it.
 *
 * `rotation` uses the same convention as `Transform.rotation`: radians, and a
 * positive value turns the box clockwise on screen (the renderer flips y, so
 * in y-up world space that is a negative math angle).
 */
export class BoxWorldCollider extends WorldCollider {
    dim: Vector2;
    rotation: number;
    center: Vector2;
    constructor(dim: Vector2, rotation: number, center: Vector2) {
        super();
        this.dim = dim;
        this.rotation = rotation;
        this.center = center;
    }
    toLocal(direction: Vector2): Vector2 {
        return direction.rotated(this.rotation);
    }
    toWorld(direction: Vector2): Vector2 {
        return direction.rotated(-this.rotation);
    }
    axes(): [Vector2, Vector2] {
        return [this.toWorld(new Vector2(1, 0)), this.toWorld(new Vector2(0, 1))];
    }
    // Smallest axis-aligned box containing the rotated rectangle. The
    // rotation direction doesn't matter here since only |cos| and |sin| are used.
    fitAABB(): AABB {
        const c = Math.abs(Math.cos(this.rotation));
        const s = Math.abs(Math.sin(this.rotation));
        const hx = (this.dim.x*c + this.dim.y*s) / 2;
        const hy = (this.dim.x*s + this.dim.y*c) / 2;
        return {
            minX: this.center.x-hx,
            minY: this.center.y-hy,
            maxX: this.center.x+hx,
            maxY: this.center.y+hy,
        };
    }
}

export class BoxCollider extends Collider<BoxWorldCollider> {
    dim: Vector2;
    rotation: number;
    constructor(dim: Vector2, rotation: number = 0) {
        super();
        this.dim = dim;
        this.rotation = rotation;
    }
    worldCollider(worldTransform: WorldTransform): BoxWorldCollider {
        const scaledDim = new Vector2(
            this.dim.x * worldTransform.worldScale.x,
            this.dim.y * worldTransform.worldScale.y,
        );
        return new BoxWorldCollider(
            scaledDim,
            worldTransform.worldRotation + this.rotation,
            worldTransform.worldPosition,
        );
    }
}


