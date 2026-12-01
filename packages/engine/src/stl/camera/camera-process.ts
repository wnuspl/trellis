import {Process} from "../../model/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {CameraOperator} from "./camera-operator-component.js";
import {Transform} from "../../core/index.js";

export class CameraProcess extends Process {
    update(ctx: InstanceContext) {
        const candidates = ctx.scene.query([CameraOperator]);
        if (!candidates || !candidates.length) return;
        const target = candidates[0]!;
        const cameraOperator = target.get(CameraOperator);
        ctx.camera.zoom = cameraOperator.zoom;
        ctx.camera.position = target.worldTransform.worldPosition.plus(cameraOperator.position);
    }
}