import {Component} from "../../model/index.js";
import {Camera} from "../../pixijs/camera.js";
import {Vector2} from "../../utils/index.js";

export class CameraOperator extends Component {
    position: Vector2;
    zoom: number;
    constructor(args?: { position?: Vector2, zoom?: number }) {
        super();
        this.position = args?.position ?? new Vector2(0,0);
        this.zoom = args?.zoom ?? 1;
    }
}