import { GameObject } from "./game-object.js";
import type { Transform } from "../core/transform.js";
import type {Component, ComponentChangeMetaData, ComponentConstructor} from "./component.js";
import type {MutableFrameChanges} from "./frame-changes.js";
import {ChangeLog} from "../change-log.js";
import type {WorldTransform} from "../core/world-transform.js";

type ComponentStorage = Map<GameObject, Component>;

export class Registry {
    #storage: Map<ComponentConstructor, ComponentStorage>;
    #gameObjects: Set<GameObject>;
    #changeLog: Map<ComponentConstructor, ChangeLog<ComponentChangeMetaData<Component>>>
    frameChanges: MutableFrameChanges | null = null;
    constructor() {
        this.#storage = new Map();
        this.#gameObjects = new Set();
        this.#changeLog = new Map();
    }
    isAlive(gameObject: GameObject) {
        return this.#gameObjects.has(gameObject);
    }
    createGameObject(): GameObject {
        const gameObject = new GameObject(this);
        this.#gameObjects.add(gameObject);
        if (this.frameChanges) this.frameChanges.createdGameObjects.add(gameObject);
        return gameObject;
    }
    destroyGameObject(gameObject: GameObject) {
        this.#gameObjects.delete(gameObject);
        if (this.frameChanges) this.frameChanges.destroyedGameObjects.add(gameObject);
        for (const storage of this.#storage.values()) {
            storage.delete(gameObject);
            this.#gameObjects.delete(gameObject);
        }
    }
    registerComponent(...typeArray: ComponentConstructor[]) {
        for (const type of typeArray) {
            if (!this.#storage.has(type)) {
                this.#storage.set(type, new Map());
                this.#changeLog.set(type, new ChangeLog());
            }
        }
    }
    addComponent(gameObject: GameObject, component: Component) {
        const type = component.constructor as ComponentConstructor;
        this.registerComponent(type);
        const storage = this.#storage.get(type)!;
        const log = this.#changeLog.get(type)!;
        storage.set(gameObject, component);
        component._assignTracker(log.createTracker());
    }
    getComponent<T extends Component>(gameObject: GameObject, type: ComponentConstructor<T>): T | undefined {
        const storage = this.#storage.get(type);
        if (!storage) {
            console.error(`Component ${type} does not exist or is not registered.`);
            return;
        }
        const component = storage.get(gameObject);
        return <T | undefined> component;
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
        const storage = this.#storage.get(type);
        if (!storage) {
            console.error(`Component ${type} does not exist or is not registered.`);
            return false;
        }
        const component = storage.get(gameObject);
        return !!component;
    }
    createChangeReader<T extends Component>(type: ComponentConstructor<T>) {
        const log = this.#changeLog.get(type);
        if (!log) {
            console.error(`Component ${type} does not exist or is not registered.`);
            return;
        }
        return log.createReader();
    }
    query<const R extends readonly ComponentConstructor[]>(typeArray: R, pool?: Set<GameObject>): GameObject<Transform | WorldTransform | InstanceType<R[number]>>[] {
        if (!pool) pool = this.#gameObjects;
        if (typeArray.length == 0) {
            return Array.from(pool) as GameObject<any>[];
        }

        const intersection = new Set(pool);
        for (const type of typeArray) {
            const storage = this.#storage.get(type);
            if (!storage) {
                // console.error(`Component ${type.name} does not exist or is not registered.`);
                return [];
            }
            const uuids = new Set(storage.keys());

            for (const uuid of intersection) {
                if (!uuids.has(uuid)) {
                    intersection.delete(uuid);
                }
            }
        }

        return Array.from(intersection) as GameObject<any>[];
    }
}