import { Uuid } from "../utils/uuid.js";
import {
    Component,
    type ComponentChangeMetaData,
    type ComponentChangeReader,
    type ComponentConstructor, type Expand
} from "./component.js"
import type { Registry } from "./registry.js";
import {Behavior, type BehaviorConstructor} from "./behavior.js";

import { Transform} from "../core/transform.js";
import {WorldTransform} from "../core/world-transform.js";
import type {ChangeTracker} from "../change-log.js";
import type {BroadcastQueueReader} from "../utils/queue.js";

/**
 * C is the set of components this object is known to have. `in` makes an object
 * with more components usable anywhere one with fewer is expected.
 */


export type BaseComponents = Transform | WorldTransform

export class GameObjectBase<in C extends Component = BaseComponents> {
    #uuid: Uuid;
    #registry: Registry;
    #behaviors: Map<BehaviorConstructor<any,any>, Behavior<any>>;
    #tracker!: ChangeTracker<GameObject>
    constructor(registry: Registry) {
        this.#registry = registry;
        this.#uuid = new Uuid();
        this.#behaviors = new Map();

        this.add(new Transform());
        this.add(new WorldTransform());
    }
    isAlive() {
        return this.#registry.isAlive(this as GameObject<any>);
    }
    get<T extends C>(type: ComponentConstructor<T>): T;
    get<T extends Component>(type: ComponentConstructor<T>): T | undefined;
    get(type: ComponentConstructor): Component | undefined {
        return this.#registry.getComponent(this as GameObject<any>, type);
    }
    add<T extends Component>(component: T): GameObject<C | T> {
        this.#registry.addComponent(this as GameObject<any>, component);
        return this as GameObject<C | T>;
    }
    has<T extends Component>(type: ComponentConstructor<T>): boolean {
        return this.#registry.hasComponent(this as GameObject<any>, type);
    }
    remove(type: ComponentConstructor): this {
        this.#registry.removeComponent(this as GameObject<any>, type);
        return this;
    }
    /**
     * Narrows the type to include T, throwing if the object doesn't have it.
     * Use where the component set was lost, e.g. `onInit` callbacks or query results:
     * `gameObject.expect(SpriteRenderer).attach(...)`.
     */
    expect<T extends Component>(type: ComponentConstructor<T>): GameObject<C | T> {
        if (!this.get(type)) {
            throw new Error(`Game Object ${this.uuid.id} has no ${type.name}`);
        }
        return this as GameObject<C | T>;
    }
    // `this: GameObject<N>` only matches if the object already has every component N needs.
    attach<T extends Behavior<N>, N extends Component>(
        this: GameObject<NoInfer<N>>,
        type: new (go: GameObject<N>) => T
    ): GameObjectBase<C>;
    attach<T extends Behavior<N>, N extends Component, TConfig>(
        this: GameObject<NoInfer<N>>,
        type: new (go: GameObject<N>, config: TConfig) => T,
        config: TConfig
    ): GameObjectBase<C>
    attach(type: any, config?: any): GameObjectBase<C> {
        const existing = this.#behaviors.get(type);
        if (existing) {
            console.error(`Tried to add behavior ${type.name} multiple times to Game Object ${this.uuid.id}`);
            return this;
        }
        for (const required of type.requires) {
            if (!this.get(required)) {
                throw new Error(`Behavior ${type.name} requires ${required.name} on Game Object ${this.uuid.id}`);
            }
        }
        const behavior = new type(this, config);
        this.#behaviors.set(type, behavior);
        return this;
    }
    _assignTracker(tracker: ChangeTracker<GameObject>) {
        this.#tracker = tracker;
    }
    modifiedSince(reader: BroadcastQueueReader<ChangeTracker<GameObject>>) {
        return this.#tracker.modifiedSince(reader);
    }
    get tracker() {
        return this.#tracker;
    }
    get uuid() {
        return this.#uuid;
    }
    get transform() {
        return this.get(Transform)!;
    }
    get worldTransform() {
        return this.get(WorldTransform)!;
    }
    get components(): readonly Component[] {
        return this.#registry.getComponents(this as GameObject<any>);
    }
    get behaviors() {
        return this.#behaviors.values();
    }
}

export class GameObject<C extends Component = BaseComponents> extends GameObjectBase<Expand<C>> {}
