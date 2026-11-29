import {BroadcastQueue, BroadcastQueueReader} from "./utils/queue.js";


export class ChangeLog<T> extends BroadcastQueue<ChangeTracker<T>> {
    furthest: number = -1;

    createTracker() {
        return new ChangeTracker(this);
    }

    get(pos: number): ChangeTracker<T> {
        if (pos >= this.furthest) this.furthest = pos;
        return super.get(pos);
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
    constructor(log: ChangeLog<T>) {
        this.#log = log;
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
