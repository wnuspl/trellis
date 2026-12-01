import {GameObject, Process} from "../../model/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {FrameEvent} from "../../events.js";
import type {MouseButton} from "../../input/input-system.js";
import {BoxWorldCollider, CircleWorldCollider, Collider} from "./collider-component.js";
import {Transform} from "../../core/index.js";
import type {BehaviorContext} from "../../model/behavior.js";

export class OnclickEvent extends FrameEvent {
    involvedGameObjects: Set<GameObject>;
    button: MouseButton;
    constructor(target: GameObject, button: MouseButton) {
        super();
        this.involvedGameObjects = new Set([target]);
        this.button = button;
    }
    gameObject() {
        return this.involvedGameObjects.values().next().value!;
    }
    static wasClicked(target: GameObject, ctx: InstanceContext | BehaviorContext, button: MouseButton) {
        for (const clickEvent of ctx.events.getFor(OnclickEvent, target)) {
            if (clickEvent.button === button) return true;
        }
        return false;
    }
}

export class OnclickProcess extends Process {
    update(ctx: InstanceContext) {
        const buttons: MouseButton[] = [];
        if (ctx.input.isMouseDown("left")) buttons.push("left");
        if (ctx.input.isMouseDown("right")) buttons.push("right");
        if (ctx.input.isMouseDown("middle")) buttons.push("middle");
        if (buttons.length == 0) return;

        const gameObjects = ctx.scene.query([Collider]);
        for (const gameObject of gameObjects) {
            const worldCollider = gameObject.get(Collider).worldCollider(gameObject.worldTransform);
            const mouseWorldPosition = ctx.camera.toWorldPosition(
                ctx.input.mouseScreenPosition()
            );
            if (worldCollider instanceof CircleWorldCollider) {
                const distance = worldCollider.center.minus(mouseWorldPosition).magnitude();
                if (distance < worldCollider.radius) {
                    for (const button of buttons) {
                        ctx.events.post(new OnclickEvent(gameObject, button));
                    }
                }
            }
            if (worldCollider instanceof BoxWorldCollider) {
                const halfDim = worldCollider.dim.scaled(0.5);
                const relative = worldCollider.toLocal(mouseWorldPosition.minus(worldCollider.center));

                if (Math.abs(relative.x) < halfDim.x && Math.abs(relative.y) < halfDim.y) {
                    for (const button of buttons) {
                        ctx.events.post(new OnclickEvent(gameObject, button));
                    }
                }
            }
        }
    }
}