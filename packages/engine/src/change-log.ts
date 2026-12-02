import {BroadcastQueue} from "./utils/queue.js";

export type ChangeKind = "added" | "modified" | "removed";

export class ChangeLog<T> extends BroadcastQueue<ChangeTracker<T>> {
    furthest: number = -1;

    createTracker(data: T) {
        return new ChangeTracker([this], data);
    }

    /** Records a one-off event carrying `data`, e.g. a created or destroyed game object. */
    push(data: T): ChangeTracker<T> {
        const tracker = this.createTracker(data);
        tracker.record();
        return tracker;
    }

    get(pos: number): ChangeTracker<T> {
        if (pos >= this.furthest) this.furthest = pos;
        return super.get(pos);
    }

    getFrom(pos: number): ChangeTracker<T>[] {
        const items = super.getFrom(pos);
        if (items.length > 0) this.get(pos + items.length - 1);
        return items;
    }

    enqueue(item: ChangeTracker<T>) {
        if (this.furthest >= item.lastPositionIn(this)) {
            super.enqueue(item);
        }
    }
}

export class ChangeTracker<T> {
    #positions: Map<ChangeLog<T>, number>;
    kind: ChangeKind = "added";
    readonly data: T;
    constructor(logs: ChangeLog<T>[], data: T) {
        this.#positions = new Map(logs.map(log => [log, -1]));
        this.data = data;
    }
    record(kind: ChangeKind = "modified") {
        if (this.kind === "removed") return;
        this.kind = kind;
        for (const log of this.#positions.keys()) {
            const tail = log.tail;
            log.enqueue(this);
            // Only move when actually enqueued; a skipped duplicate keeps pointing at its own unread entry.
            if (log.tail > tail) this.#positions.set(log, log.tail - 1);
        }
    }
    lastPositionIn(log: ChangeLog<T>) {
        return this.#positions.get(log) ?? -1;
    }
    modifiedSince(reader: { readonly nextPosition: number, readonly queue: object }) {
        return reader.nextPosition - 1 < this.lastPositionIn(reader.queue as ChangeLog<T>);
    }
}
