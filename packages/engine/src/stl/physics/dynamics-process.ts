import {Process} from "../../model/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {Transform} from "../../core/index.js";
import {PhysicsBody} from "./physics-body-component.js";
import type {PhysicsContext} from "./physics-process.js";
import {Collider} from "./collider-component.js";

export class DynamicsProcess extends Process {
    static GRAVITY_ACCELERATION: number = -0.35;
    update(ctx: PhysicsContext) {
        for (const gameObject of ctx.bodies) {
            const physicsBody = gameObject.get(PhysicsBody)!;
            if (physicsBody.static) continue;

            const dv = physicsBody.gravityScale*DynamicsProcess.GRAVITY_ACCELERATION*ctx.dt;
            physicsBody.velocity.y += dv;

            gameObject.transform.position.add(physicsBody.velocity.scaled(ctx.dt));

        }
    }
}

