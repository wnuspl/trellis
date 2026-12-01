import { describe, expect, it } from "vitest";
import { BroadcastQueue, Queue } from "./queue.js";


describe("Queue", () => {
    it("returns undefined when empty", () => {
        const q = new Queue<number>();
        expect(q.dequeue()).toBeUndefined();
    });

    it("dequeues in FIFO order", () => {
        const q = new Queue<number>();
        q.enqueue(1);
        q.enqueue(2);
        q.enqueue(3);
        expect(q.dequeue()).toBe(1);
        expect(q.dequeue()).toBe(2);
        expect(q.dequeue()).toBe(3);
        expect(q.dequeue()).toBeUndefined();
    });

    it("keeps working after being drained", () => {
        const q = new Queue<string>();
        q.enqueue("a");
        expect(q.dequeue()).toBe("a");
        expect(q.dequeue()).toBeUndefined();
        q.enqueue("b");
        expect(q.dequeue()).toBe("b");
    });

    it("handles interleaved enqueue and dequeue", () => {
        const q = new Queue<number>();
        q.enqueue(1);
        q.enqueue(2);
        expect(q.dequeue()).toBe(1);
        q.enqueue(3);
        expect(q.dequeue()).toBe(2);
        expect(q.dequeue()).toBe(3);
    });

    it("preserves falsy values", () => {
        const q = new Queue<number | string | null>();
        q.enqueue(0);
        q.enqueue("");
        q.enqueue(null);
        expect(q.dequeue()).toBe(0);
        expect(q.dequeue()).toBe("");
        expect(q.dequeue()).toBeNull();
    });
});

describe("BroadcastQueue", () => {
    it("delivers every item to every reader", () => {
        const q = new BroadcastQueue<number>();
        const a = q.createReader();
        const b = q.createReader();
        q.enqueue(1);
        q.enqueue(2);
        expect(a.drain()).toEqual([1, 2]);
        expect(b.drain()).toEqual([1, 2]);
    });

    it("reports empty and returns undefined without moving past the tail", () => {
        const q = new BroadcastQueue<number>();
        const r = q.createReader();
        expect(r.isEmpty()).toBe(true);
        expect(r.next()).toBeUndefined();
        expect(r.next()).toBeUndefined();
        q.enqueue(7);
        expect(r.isEmpty()).toBe(false);
        expect(r.next()).toBe(7);
    });

    it("lets readers progress independently", () => {
        const q = new BroadcastQueue<number>();
        const fast = q.createReader();
        const slow = q.createReader();
        q.enqueue(1);
        q.enqueue(2);
        q.enqueue(3);
        expect(fast.drain()).toEqual([1, 2, 3]);
        expect(slow.next()).toBe(1);
        q.enqueue(4);
        expect(fast.drain()).toEqual([4]);
        expect(slow.drain()).toEqual([2, 3, 4]);
    });

    it("only shows a new reader items enqueued after it was created", () => {
        const q = new BroadcastQueue<string>();
        const early = q.createReader();
        q.enqueue("before");
        const late = q.createReader();
        q.enqueue("after");
        expect(early.drain()).toEqual(["before", "after"]);
        expect(late.drain()).toEqual(["after"]);
    });

    it("drops items enqueued while there are no readers", () => {
        const q = new BroadcastQueue<number>();
        q.enqueue(1);
        q.enqueue(2);
        expect(q.tail).toBe(q.base);
        const r = q.createReader();
        expect(r.isEmpty()).toBe(true);
    });

    it("trims items once the slowest reader has passed them", () => {
        const q = new BroadcastQueue<number>();
        const a = q.createReader();
        const b = q.createReader();
        q.enqueue(1);
        q.enqueue(2);
        q.enqueue(3);
        expect(q.base).toBe(0);

        a.drain();
        expect(q.base).toBe(0); // b still needs everything

        b.next();
        expect(q.base).toBe(1);
        b.drain();
        expect(q.base).toBe(3);
        expect(q.tail).toBe(3);
    });

    it("does not trim when a faster reader leaves an otherwise empty level", () => {
        const q = new BroadcastQueue<number>();
        const slow = q.createReader();
        const fast = q.createReader();
        for (let i = 0; i < 5; i++) q.enqueue(i);
        fast.next();
        fast.next();
        fast.next();
        expect(q.base).toBe(0);
        expect(slow.drain()).toEqual([0, 1, 2, 3, 4]);
    });

    it("keeps reads correct across trimming", () => {
        const q = new BroadcastQueue<number>();
        const a = q.createReader();
        const b = q.createReader();
        for (let i = 0; i < 4; i++) q.enqueue(i);
        a.drain();
        expect(b.next()).toBe(0);
        expect(b.next()).toBe(1);
        q.enqueue(4);
        expect(a.next()).toBe(4);
        expect(b.drain()).toEqual([2, 3, 4]);
    });

    it("trims past a closed slow reader", () => {
        const q = new BroadcastQueue<number>();
        const slow = q.createReader();
        const fast = q.createReader();
        q.enqueue(1);
        q.enqueue(2);
        fast.drain();
        expect(q.base).toBe(0);
        slow.close();
        expect(q.base).toBe(2);
        q.enqueue(3);
        expect(fast.drain()).toEqual([3]);
    });

    it("clears the buffer when the last reader closes", () => {
        const q = new BroadcastQueue<number>();
        const r = q.createReader();
        q.enqueue(1);
        q.enqueue(2);
        r.close();
        expect(q.base).toBe(q.tail);
        q.enqueue(3); // no readers: dropped
        expect(q.base).toBe(q.tail);
    });

    it("works with many readers at different positions", () => {
        const q = new BroadcastQueue<number>();
        const readers = [q.createReader(), q.createReader(), q.createReader()];
        for (let i = 0; i < 10; i++) q.enqueue(i);
        readers.forEach((r, i) => {
            for (let k = 0; k < i * 3; k++) r.next();
        });
        expect(q.base).toBe(0);
        readers[0]!.next();
        expect(q.base).toBe(1);
        readers.forEach(r => r.close());
        expect(q.base).toBe(q.tail);
    });

    it("drains properly", () => {
        const q = new BroadcastQueue<number>();
        const r = q.createReader();
        q.enqueue(1);
        q.enqueue(2);
        q.enqueue(3);
        q.enqueue(4);
        expect(r.drain()).toStrictEqual([1,2,3,4]);
        expect(r.next()).toBe(undefined);
    })
});
