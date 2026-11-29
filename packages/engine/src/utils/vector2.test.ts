import { describe, expect, it } from "vitest";
import { Vector2 } from "./vector2.js";

describe("Vector2", () => {
    it("adds two vectors", () => {
        const v = new Vector2(1, 2).plus(new Vector2(3, 4));
        expect(v.toJSON()).toEqual({ x: 4, y: 6 });
    });

    it("computes magnitude", () => {
        expect(new Vector2(3, 4).magnitude()).toBe(5);
    });

    it("normalizes to unit length", () => {
        expect(new Vector2(10, 0).normalized().magnitude()).toBeCloseTo(1);
    });

    it("deserializes the legacy _x/_y shape", () => {
        expect(Vector2.from({ _x: 1, _y: 2 }).equals(new Vector2(1, 2))).toBe(true);
    });
});
