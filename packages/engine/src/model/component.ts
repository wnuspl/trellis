import {applyPatch, serializableKeys, toPlain, type Serialized} from "./serialization.js";
import type {ChangeTracker} from "../change-log.js";
import type {GameObject} from "./game-object.js";
import type {BroadcastQueueReader} from "../utils/queue.js";

// `abstract new` so abstract base components (e.g. Collider) can be used to
// get/query any of their concrete subclasses.
export type ComponentConstructor<T extends Component = Component> = (abstract new (...args: any[]) => T) & {
    /** @deprecated Scene loading patches existing components with deserialize(). */
    from(data: object): Component
};

export type ComponentChangeMetaData<T extends Component> = {component: T, gameObject: GameObject};
export type ComponentChangeReader<T extends Component> = BroadcastQueueReader<ChangeTracker<ComponentChangeMetaData<T>>>;

export class Component {
    #tracker!: ChangeTracker<ComponentChangeMetaData<Component>>;

    _assignTracker(tracker: ChangeTracker<ComponentChangeMetaData<Component>>) {
        this.#tracker = tracker;
    }

    get tracker() {
        return this.#tracker;
    }

    modifiedSince(reader: { readonly nextPosition: number, readonly queue: object }) {
        return this.#tracker.modifiedSince(reader);
    }
    /**
     * Saveable state as JSON-safe data. By default: public fields and
     * getter/setter pairs, skipping names that start with "_".
     * Override to choose the fields yourself.
     */
    serialize(): Record<string, Serialized> {
        return toPlain(this) as Record<string, Serialized>;
    }
    /**
     * Applies (possibly partial) saved data to this component in place.
     * Unknown top-level keys are ignored with a warning.
     */
    deserialize(data: Record<string, unknown>): void {
        const known = new Set(serializableKeys(this));
        const accepted: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(data)) {
            if (known.has(key)) {
                accepted[key] = value;
            } else {
                console.warn(`${this.constructor.name} has no serializable property "${key}" (ignoring)`);
            }
        }
        applyPatch(this, accepted);
    }
    /** @deprecated Scene loading patches existing components with deserialize(). */
    static from(data: object): Component {
        console.error(`Component from ${this.name} used but not defined`);
        return new Component();
    }
}

export type Implied<T> = T extends Tag<infer I> ? I : never;
export type Expand<C, Seen = never> = C | ExpandImplied<C, Seen>;
export type ExpandImplied<C, Seen> = [Exclude<C, Seen>] extends [never] ? never
    : Expand<Implied<Exclude<C, Seen>>, Seen | C>;

export abstract class Tag<I extends Component = never> extends Component {
    declare readonly __implies: I;
}
