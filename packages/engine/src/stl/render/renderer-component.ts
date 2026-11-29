import { Component } from "../../model/component.js";
import {Vector2} from "../../utils/index.js";
import {TrackedVector2} from "../../utils/tracked-vector2.js";

export type RendererConfig = {opacity?: number, scale?: Vector2, z?: number};

export abstract class RendererComponent extends Component {
    #opacity: number;
    #scale: TrackedVector2;
    #z: number;
    constructor(config: RendererConfig) {
        super();
        this.#opacity = config.opacity ?? 1;
        this.#scale = TrackedVector2.fromVector2(config.scale ?? new Vector2(1,1));
        this.#z = config.z ?? 0;
    }
    _assignTracker(tracker: Parameters<Component["_assignTracker"]>[0]) {
        super._assignTracker(tracker);
        this.#scale.tracker = tracker;
        if (this.#scale.backloggedChange) tracker.record();
    }
    set opacity(opacity: number) {
        if (this.#opacity != opacity) this.tracker.record();
        this.#opacity = opacity;
    }
    set scale(scale: Vector2) {
        if (!this.#scale.equals(scale)) this.tracker.record();
        this.#scale.x = scale.x;
        this.#scale.y = scale.y;
    }
    set z(z: number) {
        if(this.#z != z) this.tracker.record();
        this.#z = z;
    }
    get opacity() {
        return this.#opacity;
    }
    get scale(): Vector2 {
        return this.#scale;
    }
    get z() {
        return this.#z;
    }
}
