import { Component } from "../../model/component.js";
import {Vector2} from "../../utils/index.js";
import {markModification} from "../../tracked.js";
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
    set opacity(opacity: number) {
        if (this.#opacity != opacity) markModification(this);
        this.#opacity = opacity;
    }
    set scale(scale: Vector2) {
        if (!this.#scale.equals(scale)) markModification(this);
        this.#scale.x = scale.x;
        this.#scale.y = scale.y;
    }
    set z(z: number) {
        if(this.#z != z) markModification(this);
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
