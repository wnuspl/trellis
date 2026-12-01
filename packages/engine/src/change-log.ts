import {BroadcastQueue, BroadcastQueueReader} from "./utils/queue.js";


export class ChangeLog<T> extends BroadcastQueue<ChangeTracker<T>> {
    furthest: number = -1;

    createTracker(data: T) {
        return new ChangeTracker(this, data);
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
        if (this.furthest >= item.lastPosition) {
            super.enqueue(item);
        }
    }
}

export class ChangeTracker<T> {
    #log: ChangeLog<T>;
    #lastPosition: number = -1;
    readonly data: T;
    constructor(log: ChangeLog<T>, data: T) {
        this.#log = log;
        this.data = data;
    }
    record() {
        const tail = this.#log.tail;
        this.#log.enqueue(this);
        // Only move when actually enqueued; a skipped duplicate keeps pointing at its own unread entry.
        if (this.#log.tail > tail) this.#lastPosition = this.#log.tail-1;
    }
    get lastPosition() {
        return this.#lastPosition;
    }
    modifiedSince(reader: BroadcastQueueReader<ChangeTracker<T>>) {
        const readUpTo = reader.nextPosition-1;
        return readUpTo < this.#lastPosition;
    }
}
