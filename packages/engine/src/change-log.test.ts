import { describe, expect, it } from "vitest";
import {ChangeLog} from "./change-log";

describe("change log", () => {
    it("tracker records can be read", async () => {
        const log = new ChangeLog<number>();
        const tracker1 = log.createTracker(0);
        const tracker2 = log.createTracker(0);
        const reader = log.createReader();

        tracker1.record();
        tracker2.record();
        expect(reader.next()).toBe(tracker1);
        expect(reader.next()).toBe(tracker2);
    });
    it("records can be read by multiple readers independently", async () => {
        const log = new ChangeLog<number>();
        const tracker1 = log.createTracker(0);
        const tracker2 = log.createTracker(0);
        const reader1= log.createReader();
        const reader2 = log.createReader();

        tracker1.record();
        tracker2.record();
        expect(reader1.next()).toBe(tracker1);
        expect(reader1.next()).toBe(tracker2);
        expect(reader2.next()).toBe(tracker1);
        expect(reader2.next()).toBe(tracker2);
    });

    it("tracker doesn't duplicate", async () => {
        const log = new ChangeLog<number>();
        const tracker = log.createTracker(0);
        const reader = log.createReader();

        tracker.record();
        tracker.record();
        expect(reader.next()).toBe(tracker);
        expect(reader.next()).toBe(undefined);
    });

    it("tracker duplicates if reader is past last record", async () => {
        const log = new ChangeLog<number>();
        const tracker = log.createTracker(0);
        const reader1 = log.createReader();
        const reader2 = log.createReader();

        tracker.record();
        expect(reader1.next()).toBe(tracker);
        tracker.record();
        expect(reader1.next()).toBe(tracker);

        expect(reader2.next()).toBe(tracker);
        expect(reader2.next()).toBe(tracker);
    })

    it("last record duplication in context", async () => {
        const log = new ChangeLog<number>();
        const tracker1 = log.createTracker(0);
        const tracker2 = log.createTracker(0);
        const reader1 = log.createReader();
        const reader2 = log.createReader();

        tracker1.record();
        expect(reader1.next()).toBe(tracker1);
        tracker2.record();
        tracker1.record();
        expect(reader2.next()).toBe(tracker1)
        tracker2.record();
        expect(reader1.next()).toBe(tracker2);
        expect(reader1.next()).toBe(tracker1);
        expect(reader1.next()).toBe(undefined);
        expect(reader2.next()).toBe(tracker2);
        expect(reader2.next()).toBe(tracker1);
        expect(reader2.next()).toBe(undefined);
    });

    it("tracker carries its data", async () => {
        const log = new ChangeLog<string>();
        const tracker = log.createTracker("a");
        const reader = log.createReader();

        tracker.record();
        expect(reader.next()?.data).toBe("a");
    });

    it("push records one entry per call", async () => {
        const log = new ChangeLog<string>();
        const reader = log.createReader();

        log.push("a");
        log.push("a");
        expect(reader.next()?.data).toBe("a");
        expect(reader.next()?.data).toBe("a");
        expect(reader.next()).toBe(undefined);
    });
})
