import {Vector2} from "./vector2.js";
import type {ChangeTracker} from "../change-log.js";

export class TrackedVector2 extends Vector2 {
    tracker: ChangeTracker<any> | undefined = undefined;
    backloggedChange: boolean = false;
    set x(value: number) {
        if (value != super.x) this.tracker ? this.tracker.record() : this.backloggedChange = true;
        super.x = value;
    }
    set y(value: number) {
        if (value != super.y) this.tracker ? this.tracker.record() : this.backloggedChange = true;
        super.y = value;
    }
    get x(): number {
        return this._x;
    }
    get y(): number {
        return this._y;
    }

    static fromVector2(vector: Vector2) {
        return new TrackedVector2(vector.x, vector.y);
    }
}