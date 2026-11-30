import {Profile} from "../instance/index.js";
import {BroadcastProcess, CreateProcess, DestroyProcess, SceneTransferProcess, Transform, TransformProcess} from "../core/index.js";
import {Collider, OnclickProcess, PhysicsBody, PhysicsProcess} from "./physics/index.js";
import {GraphicsRenderProcess, SpriteAnimationProcess, SpriteRenderer, SpriteRenderProcess, TextRendererComponent, TextRenderProcess} from "./render/index.js";
import {CameraOperator, CameraProcess } from "./camera/index.js";

export class GameProfile extends Profile {
    async init() {
        const instance = this.instance;
        instance.registry.registerComponent(
            Transform, CameraOperator, Collider, PhysicsBody, SpriteRenderer, TextRendererComponent,
        );
        instance.registerProcess(SceneTransferProcess);
        instance.registerProcess(DestroyProcess);
        instance.registerProcess(CreateProcess);
        instance.registerProcess(BroadcastProcess);
        instance.registerProcess(PhysicsProcess);
        instance.registerProcess(TransformProcess);
        instance.registerProcess(CameraProcess)
        instance.registerProcess(SpriteAnimationProcess);
        instance.registerProcess(SpriteRenderProcess);
        instance.registerProcess(GraphicsRenderProcess);
        instance.registerProcess(TextRenderProcess);
        instance.registerProcess(OnclickProcess);
        await super.init();
    }
}