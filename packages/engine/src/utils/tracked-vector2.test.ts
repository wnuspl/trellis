import {describe, it, expect } from "vitest";
import {ChangeLog} from "../change-log";
import {TrackedVector2} from "./tracked-vector2";
import {Vector2} from "./vector2";

describe("TrackedVector2", () => {
    it("records different x, y", async () => {
        const log = new ChangeLog<number>();
        const tracker = log.createTracker(0);
        const reader = log.createReader();

        const vec = TrackedVector2.fromVector2(new Vector2(5,5));
        vec.tracker = tracker;

        vec.x = 0;
        expect(reader.next()).toBe(tracker);
        expect(reader.next()).toBe(undefined);

        vec.y = 0;
        expect(reader.next()).toBe(tracker);
        expect(reader.next()).toBe(undefined);
    });
    it("doesn't record samee x, y", async () => {
        const log = new ChangeLog<number>();
        const tracker = log.createTracker(0);
        const reader = log.createReader();

        const vec = TrackedVector2.fromVector2(new Vector2(5,5));
        vec.tracker = tracker;

        vec.x = 5;
        expect(reader.next()).toBe(undefined);

        vec.y = 5;
        expect(reader.next()).toBe(undefined);
    });
})
