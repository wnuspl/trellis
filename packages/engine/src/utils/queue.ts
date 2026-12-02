export class BroadcastQueue<T> {
    #items: T[] = [];
    #base = 0;
    protected  levels = new Map<number, Set<BroadcastQueueReader<T>>>();

    get base() { return this.#base; }
    get tail() { return this.#base + this.#items.length; }

    enqueue(item: T): void {
        if (this.levels.size === 0) return; // no readers, nothing to keep
        this.#items.push(item);
    }

    createReader(filter?: (item: T) => boolean): BroadcastQueueReader<T> {
        const reader = new BroadcastQueueReader(this, this.tail, filter); // only sees new items
        this.#join(reader, this.tail);
        return reader;
    }

    /** @internal */ get(pos: number): T { return this.#items[pos - this.#base]!; }
    /** @internal */ getFrom(pos: number): T[] { return this.#items.slice(pos-this.#base); }

    /** @internal */ move(reader: BroadcastQueueReader<T>, from: number, to: number) {
        this.#leave(reader, from);
        this.#join(reader, to);
        this.#advance();
    }

    /** @internal */ remove(reader: BroadcastQueueReader<T>, at: number) {
        this.#leave(reader, at);
        this.#advance();
    }

    #join(r: BroadcastQueueReader<T>, pos: number) {
        let s = this.levels.get(pos);
        if (!s) this.levels.set(pos, s = new Set());
        s.add(r);
    }

    #leave(r: BroadcastQueueReader<T>, pos: number) {
        const s = this.levels.get(pos)!;
        s.delete(r);
        if (s.size === 0) this.levels.delete(pos);
    }

    // drop items until the slowest reader is at base (or no readers remain)
    #advance() {
        if (this.levels.size === 0) { this.#base = this.tail; this.#items.length = 0; return; }
        while (this.#base < this.tail && !this.levels.has(this.#base)) {
            this.#items.shift();
            this.#base++;
        }
    }
}

export class BroadcastQueueReader<T> {
    #queue: BroadcastQueue<T>;
    #next: number;
    #filter: ((item: T) => boolean) | undefined;

    constructor(queue: BroadcastQueue<T>, start: number, filter?: (item: T) => boolean) {
        this.#queue = queue;
        this.#next = start;
        this.#filter = filter;
    }

    isEmpty(): boolean { return this.#next >= this.#queue.tail; }

    get nextPosition(): number {
        return this.#next;
    }

    next(): T | undefined {
        while (!this.isEmpty()) {
            const item = this.#queue.get(this.#next);
            this.#queue.move(this, this.#next, ++this.#next);
            if (!this.#filter || this.#filter(item)) return item;
        }
        return undefined;
    }

    drain(): T[] {
        const items = this.#queue.getFrom(this.#next);
        if (items.length === 0) return items;
        const from = this.#next;
        this.#next += items.length;
        this.#queue.move(this, from, this.#next);
        return this.#filter ? items.filter(this.#filter) : items;
    }

    close(): void { this.#queue.remove(this, this.#next); }
}


export class Queue<T> {
    #queue: BroadcastQueue<T>;
    #reader: BroadcastQueueReader<T>;
    constructor() {
        this.#queue = new BroadcastQueue<T>();
        this.#reader = this.#queue.createReader();
    }
    enqueue(value: T) {
        this.#queue.enqueue(value);
    }
    dequeue(): T | undefined {
        return this.#reader.next();
    }
    isEmpty(): boolean {
        return this.#queue.tail == this.#queue.base;
    }

}