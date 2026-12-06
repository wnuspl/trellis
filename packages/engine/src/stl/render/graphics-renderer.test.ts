import {describe, expect, it} from "vitest";
import {GraphicsRenderer} from "./graphics-renderer-component.js";
import {CircleShape} from "./graphics-shapes.js";
import {WorldGraphics} from "../../pixijs/world-graphics.js";
import {Vector2} from "../../utils/vector2.js";

/** Counts tracker.record() calls on a component that isn't in a scene. */
function track(component: GraphicsRenderer) {
    const counter = { records: 0 };
    component._assignTracker({ record: () => counter.records++ } as any);
    return counter;
}

describe("GraphicsRenderer shapes", () => {
    it("edits a returned handle in place and records the change", () => {
        const g = new GraphicsRenderer();
        const counter = track(g);
        const circle = g.add({ type: "circle", radius: 2 });
        expect(circle).toBeInstanceOf(CircleShape);
        const draw = circle.drawVersion;

        circle.radius = 3;
        expect(circle.drawVersion).toBe(draw + 1);
        circle.offset.x += 1;
        expect(circle.drawVersion).toBe(draw + 1);
        expect(circle.offsetVersion).toBe(1);
        expect(counter.records).toBe(3);

        circle.radius = 3; // unchanged: nothing recorded
        expect(counter.records).toBe(3);
    });

    it("setting a similar list keeps the same handles", () => {
        const g = new GraphicsRenderer({ shapes: [{ type: "circle", radius: 1, stroke: { color: "#fff" } }] });
        const counter = track(g);
        const before = g.shapes[0];
        g.shapes = [{ type: "circle", radius: 5, stroke: { color: "#fff" } }];
        expect(g.shapes[0]).toBe(before);
        expect((g.shapes[0] as CircleShape).radius).toBe(5);
        expect(counter.records).toBe(1);

        g.shapes = [{ type: "rect", size: { x: 1, y: 1 } }];
        expect(g.shapes[0]).not.toBe(before);
        expect(before!._owner).toBeNull();
    });

    it("removed handles stop recording", () => {
        const g = new GraphicsRenderer();
        const counter = track(g);
        const circle = g.add({ type: "circle", radius: 1 });
        g.remove(circle);
        const records = counter.records;
        circle.radius = 9;
        expect(counter.records).toBe(records);
    });

    it("round-trips through serialize/deserialize", () => {
        const g = new GraphicsRenderer({ pixelSize: 4 });
        g.add({ type: "polygon", points: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { _x: 0, _y: 1 }], fill: { color: "#f00" } });
        g.add({ type: "line", from: new Vector2(0, 0), to: new Vector2(2, 2), stroke: { color: "#0f0", width: 3 } });
        const data = g.serialize();

        const copy = new GraphicsRenderer();
        copy.deserialize(JSON.parse(JSON.stringify(data)));
        expect(copy.serialize()).toEqual(data);
        expect(copy.pixelSize).toBe(4);
    });
});

describe("WorldGraphics", () => {
    it("redraws only changed shapes and keeps children for moved ones", () => {
        const a = new CircleShape({ radius: 1, fill: { color: "#fff" } });
        const b = new CircleShape({ radius: 2, fill: { color: "#fff" } });
        const world = new WorldGraphics();
        world.update([a, b]);
        const container = world.container();
        const [ga, gb] = container.children;
        expect(container.children.length).toBe(2);

        let cleared = 0;
        const clear = ga!.constructor.prototype.clear;
        (ga as any).clear = function () { cleared++; return clear.call(this); };
        (gb as any).clear = function () { cleared += 100; return clear.call(this); };

        a.offset.x = 5;
        world.update([a, b]);
        expect(cleared).toBe(0);
        expect(ga!.position.x).toBe(5);

        a.radius = 4;
        world.update([a, b]);
        expect(cleared).toBe(1);

        world.update([b, a]);
        expect(container.children).toEqual([gb, ga]);
        world.update([b]);
        expect(container.children).toEqual([gb]);
    });
});
