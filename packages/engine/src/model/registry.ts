import { GameObject } from "./game-object.js";
import type { Transform } from "../core/transform.js";
import {
    Component,
    type ComponentChangeMetaData,
    type ComponentChangeReader,
    type ComponentConstructor,
    type Implied
} from "./component.js";
import {ChangeLog, ChangeTracker} from "../change-log.js";
import type {BroadcastQueueReader} from "../utils/queue.js";
import type {WorldTransform} from "../core/world-transform.js";

export type GameObjectChangeReader = BroadcastQueueReader<ChangeTracker<GameObject>>;

type ComponentStorage = Map<GameObject, Component>;

export type QueryResultType<R extends readonly ComponentConstructor[]> = Transform | WorldTransform | InstanceType<R[number]>;

export class Registry {
    #storage: Map<ComponentConstructor, ComponentStorage>;
    #subtypes: Map<ComponentConstructor,  Set<ComponentConstructor>>;
    #gameObjects: Set<GameObject>;
    #changeLog: Map<ComponentConstructor, ChangeLog<ComponentChangeMetaData<Component>>>
    #gameObjectLog: ChangeLog<GameObject>;
    constructor() {
        this.#storage = new Map();
        this.#subtypes = new Map();
        this.#gameObjects = new Set();
        this.#changeLog = new Map();
        this.#gameObjectLog = new ChangeLog();
    }
    isAlive(gameObject: GameObject) {
        return this.#gameObjects.has(gameObject);
    }
    createGameObject(): GameObject {
        const gameObject = new GameObject(this);
        gameObject._assignTracker(this.#gameObjectLog.createTracker(gameObject));
        gameObject.tracker.record();
        this.#gameObjects.add(gameObject);
        return gameObject;
    }
    destroyGameObject(gameObject: GameObject) {
        if (!this.#gameObjects.delete(gameObject)) return;
        for (const storage of this.#storage.values()) {
            storage.get(gameObject)?.tracker.record("removed");
            storage.delete(gameObject);
        }
        gameObject.tracker.record();
    }
    registerComponent(...typeArray: ComponentConstructor[]) {
        for (const type of typeArray) {
            for (let t = type; t != Component; t = Object.getPrototypeOf(t)) {
                if (!this.#storage.has(t)) {
                    this.#storage.set(t, new Map());
                    this.#changeLog.set(t, new ChangeLog());
                }
                let family = this.#subtypes.get(t);
                if (!family) this.#subtypes.set(t, family = new Set());
                family.add(type);
            }
        }
    }
    addComponent(gameObject: GameObject, component: Component) {
        const type = component.constructor as ComponentConstructor;
        this.registerComponent(type);
        this.#storage.get(type)!.set(gameObject, component);
        const logs = [];
        for (let t = type; t != Component; t = Object.getPrototypeOf(t)) logs.push(this.#changeLog.get(t)!);
        component._assignTracker(new ChangeTracker(logs, {component, gameObject}));
        component.tracker.record("added");
    }
    removeComponent(gameObject: GameObject, type: ComponentConstructor) {
        const component = this.getComponent(gameObject, type);
        if (!component) return;
        this.#storage.get(component.constructor as ComponentConstructor)!.delete(gameObject);
        component.tracker.record("removed");
    }
    // Matches `type` or any registered subclass of it, like query() does.
    // An exact match wins over a subclass.
    getComponent<T extends Component>(gameObject: GameObject, type: ComponentConstructor<T>): T | undefined {
        const family = this.#subtypes.get(type);
        if (!family) {
            console.error(`Component ${type.name} does not exist or is not registered.`);
            return;
        }
        const exact = this.#storage.get(type)?.get(gameObject);
        if (exact) return exact as T;
        for (const sub of family) {
            const component = this.#storage.get(sub)!.get(gameObject);
            if (component) return component as T;
        }
        return undefined;
    }
    getComponents(gameObject: GameObject): Component[] {
        const components: Component[] = [];
        for (const storage of this.#storage.values()) {
            const component = storage.get(gameObject);
            if (component) components.push(component);
        }
        return components;
    }
    hasComponent<T extends Component>(gameObject: GameObject, type: ComponentConstructor<T>): boolean {
        return this.getComponent(gameObject, type) !== undefined;
    }
    createChangeReader<T extends Component>(type: ComponentConstructor<T>) {
        const log = this.#changeLog.get(type);
        if (!log) {
            console.error(`Component ${type} does not exist or is not registered.`);
            return;
        }
        return log.createReader() as unknown as ComponentChangeReader<T>;
    }
    createGameObjectReader() {
        return this.#gameObjectLog.createReader();
    }


    query<const R extends readonly ComponentConstructor[]>(typeArray: R, pool?: Set<GameObject>): GameObject<QueryResultType<R>>[] {
        if (!pool) pool = this.#gameObjects;
        if (typeArray.length == 0) {
            return Array.from(pool) as GameObject<any>[];
        }

        const families: {
            family: Set<ComponentConstructor>,
            size: number
        }[] = [];
        for (const type of typeArray) {
            const family = this.#subtypes.get(type);
            if (!family) return []; // nothing can match unregistered
            let size = 0;
            for (const component of family) size += this.#storage.get(component)!.size;
            if (size == 0) return []; // no matches in a family
            families.push({ family, size });
        }

        families.sort((a, b) => a.size - b.size);
        const [initial, ...filters]  = families;

        const result: GameObject<any>[] = [];
        const seen = initial!.family.size > 1 ? new Set() : null;
        for (const subComponent of initial!.family) {
            for (const gameObject of this.#storage.get(subComponent)!.keys()) {
                if (seen) {
                    if (seen.has(gameObject)) continue;
                    seen.add(gameObject);
                }
                if (!pool.has(gameObject)) continue;
                const passes = filters.every(({ family } ) => {
                    for (const sub of family) {
                        if (this.#storage.get(sub)!.has(gameObject)) return true;
                    }
                    return false;
                });
                if (passes) result.push(gameObject);
            }
        }
        return result;
    }

    queryComponent<T extends Component>(type: ComponentConstructor<T>, pool: Set<GameObject> = this.#gameObjects) {
        const result: { gameObject: GameObject<Transform | WorldTransform | T>, component: T }[] = [];
        for (const sub of this.#subtypes.get(type) ?? []) {
            for (const [gameObject, component] of this.#storage.get(sub)!) {
                if (pool.has(gameObject)) result.push({ gameObject: gameObject.expect(type), component: component as T });
            }
        }
        return result;
    }
}