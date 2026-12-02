import { describe, expect, it } from "vitest";
import {Registry} from "./registry";
import {Transform} from "../core/transform";
import {Component} from "./component";
import {Vector2} from "../utils/index.js";

describe("registry change logs", () => {
    it("reports created and destroyed game objects", () => {
        const registry = new Registry();
        const log = registry.createGameObjectReader();

        const a = registry.createGameObject();
        const b = registry.createGameObject();
        registry.destroyGameObject(a);
        registry.destroyGameObject(a); // second destroy is a no-op

        expect(log.next()?.data).toBe(a);
        expect(log.next()?.data).toBe(b);
        expect(log.next()?.data).toBe(undefined);
        registry.destroyGameObject(b);
        expect(log.next()?.data).toBe(b);
    });

    it("component changes carry the component and game object", () => {
        const registry = new Registry();
        registry.registerComponent(Transform);
        const reader = registry.createChangeReader(Transform)!;

        const go = registry.createGameObject();
        go.get(Transform).rotation = 1;

        const change = reader.next()!;
        expect(change.data.gameObject).toBe(go);
        expect(change.data.component).toBe(go.get(Transform));
    });
    it("returns deduped game objects accounting for polymorphism in query", () => {
        class FancyTransform extends Transform {}
        class SuperFancyTransform extends FancyTransform {}
        const registry = new Registry();
        registry.registerComponent(Transform);
        registry.registerComponent(FancyTransform);
        registry.registerComponent(SuperFancyTransform);

        const a = registry.createGameObject()
            .add(new FancyTransform())

        const b = registry.createGameObject()
            .add(new SuperFancyTransform());

        const c = registry.createGameObject()
            .add(new FancyTransform())
            .add(new SuperFancyTransform());

        expect(registry.query([Transform, FancyTransform, SuperFancyTransform])).toEqual([a,c]);
        expect(registry.query([Transform, FancyTransform])).toEqual([a,b,c]);
        expect(registry.query([Transform, SuperFancyTransform])).toEqual([b,c]);
    });
    it("returns entries for every matching component with queryComponents", () => {
        class FancyTransform extends Transform {}
        const registry = new Registry();
        registry.registerComponent(Transform);
        registry.registerComponent(FancyTransform);
        registry.registerComponent()

        const a = registry.createGameObject()
            .add(new FancyTransform())

        const b = registry.createGameObject();

        expect(registry.queryComponent(Transform)).toEqual([
            {gameObject: a, component: a.transform},
            {gameObject: a, component: a.get(FancyTransform)},
            {gameObject: b, component: b.transform},
        ]);
        expect(registry.queryComponent(FancyTransform)).toEqual([
            {gameObject: a, component: a.get(FancyTransform)},
        ]);
    })
    it("get and has find a subclass through its abstract base", () => {
        abstract class Shape extends Component {}
        class Circle extends Shape {}
        const registry = new Registry();
        registry.registerComponent(Shape);

        const circle = new Circle();
        const a = registry.createGameObject().add(circle);
        const b = registry.createGameObject();

        expect(a.get(Shape)).toBe(circle);
        expect(a.has(Shape)).toBe(true);
        expect(b.get(Shape)).toBeUndefined();
        expect(b.has(Shape)).toBe(false);
    });
    it("get prefers an exact match over a subclass", () => {
        class FancyTransform extends Transform {}
        const registry = new Registry();
        registry.registerComponent(FancyTransform);
        registry.registerComponent(Transform);

        const a = registry.createGameObject().add(new FancyTransform());
        expect(a.get(Transform)).toBe(a.transform);
        expect(a.get(Transform)).not.toBe(a.get(FancyTransform));
    });
    it("component change readers skip changes for destroyed objects", () => {
        const registry = new Registry();
        registry.registerComponent(Transform);
        const reader = registry.createChangeReader(Transform)!;
        const kept = registry.createGameObject();
        const gone = registry.createGameObject();
        kept.transform.position = new Vector2(1, 0);
        gone.transform.position = new Vector2(2, 0);
        registry.destroyGameObject(gone);

        const seen = reader.drain().map(({data}) => data.gameObject);
        expect(seen).toContain(kept);
        expect(seen).not.toContain(gone);
        expect(reader.isEmpty()).toBe(true);
    });

    it("next() skips changes for destroyed objects", () => {
        const registry = new Registry();
        registry.registerComponent(Transform);
        const reader = registry.createChangeReader(Transform)!;
        const gone = registry.createGameObject();
        const kept = registry.createGameObject();
        registry.destroyGameObject(gone);

        expect(reader.next()?.data.gameObject).toBe(kept);
        expect(reader.next()).toBeUndefined();
        expect(reader.isEmpty()).toBe(true);
    });

    it("the game-object reader still reports destroyed objects", () => {
        const registry = new Registry();
        const reader = registry.createGameObjectReader();
        const go = registry.createGameObject();
        registry.destroyGameObject(go);
        expect(reader.drain().some(({data}) => data === go && !data.isAlive())).toBe(true);
    });
});
