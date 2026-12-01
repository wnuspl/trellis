
import { bench, describe } from "vitest";
import {Blueprint, Instance, TransformProcess, Vector2} from "../src";
import {createHeadlessInstance} from "../src/test-utils/headless";
import {BoxCollider, CircleCollider, Collider, PhysicsBody, PhysicsProcess} from "../src/stl";

describe("intersection of circles", () => {
        for (const n of [1, 10, 100, 500, 1000]) {
        const instance = createHeadlessInstance();
        instance.registerProcess(PhysicsProcess);
        instance.registerProcess(TransformProcess);

        const scene = instance.sceneManager.current;
        const order = [];
        for (let i = 0; i < n; i++) order.push(i);
        order.sort(() => Math.random()-0.5);
        for (const i of order) {
            scene.build(new Blueprint((gameObject) => {
                gameObject.transform.position.x = i * 1.8;
                gameObject
                    .add(new PhysicsBody({
                        gravityScale: 0
                    }))
                    .add(new CircleCollider(1));
            }));
        }

        bench(`${n} circles (60 fps is < ${16 * 1})`, () => {
            instance.step(1);
        });
    }
});

describe("falling objects onto static box", () => {
    for (const n of [1, 10, 100, 500, 1000]) {
        const instance = createHeadlessInstance();
        instance.registerProcess(PhysicsProcess);
        instance.registerProcess(TransformProcess);

        const scene = instance.sceneManager.current;
        const order = [];
        for (let i = 0; i < n; i++) order.push(i);
        order.sort(() => Math.random()-0.5);
        for (const i of order) {
            scene.build(new Blueprint((gameObject) => {
                gameObject.transform.position.x = i * 3;
                gameObject
                    .add(new PhysicsBody())
                    .add(new CircleCollider(1));
            }));
        }
        scene.build(new Blueprint((gameObject) => {
            gameObject.transform.position.y = -200;
            gameObject.transform.scale.x = n * 4;
            gameObject
                .add(new PhysicsBody({
                    static: true,
                    gravityScale: 1
                }))
                .add(new BoxCollider(new Vector2(1,1)));
        }))

        bench(`${n} circles (60 fps is < ${16 * 120})`, () => {
            instance.step(120);
        });
    }
});
