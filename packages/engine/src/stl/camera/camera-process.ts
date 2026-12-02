import {Process} from "../../model/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {CameraOperator} from "./camera-operator-component.js";

export class CameraProcess extends Process {
    update(ctx: InstanceContext) {
        const candidates = ctx.scene.queryComponent(CameraOperator);
        if (!candidates || !candidates.length) return;
        const { gameObject, component }= candidates[0]!;
        ctx.camera.zoom = component.zoom;
        ctx.camera.position = gameObject.worldTransform.worldPosition.plus(component.position);
    }
}