import {Component} from "../model/component.js";
import {TrackedVector2} from "../utils/tracked-vector2.js";
import {Vector2} from "../utils/index.js";

export class WorldTransform extends Component {
    worldPosition: Vector2;
    worldRotation: number;
    worldScale: Vector2;
    constructor(position?: Vector2, rotation?: number, scale?: Vector2) {
        super();
        this.worldPosition = position ?? new Vector2(0,0);
        this.worldRotation = rotation?? 0;
        this.worldScale = scale ?? new Vector2(1,1);
    }
}
