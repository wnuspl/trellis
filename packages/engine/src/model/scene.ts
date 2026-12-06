import type {GameObject} from "./game-object.js";
import type {QueryResultType, Registry} from "./registry.js";
import {Component, type ComponentConstructor} from "./component.js";
import type {Transform} from "../core/transform.js";
import type {WorldTransform} from "../core/world-transform.js";
import {type Blueprint, PATH_SEPARATOR} from "./blueprint.js";

/** Where a game object came from when it was built from a blueprint. */
export type BuildOrigin = {
    /** The blueprint that built this object (for a child, the child's blueprint). */
    readonly blueprint: Blueprint<any>;
    /** The object the outermost build() call created. Equal to the object itself for that object. */
    readonly instanceRoot: GameObject;
    /** Child keys from the instance root to this object. Empty for the instance root. */
    readonly path: readonly string[];
};

const EMPTY_SET: Set<GameObject> = new Set();

/** Everything a scene holds between init() and destroy(). */
type SceneState = {
    root: GameObject;
    children: Map<GameObject, Set<GameObject>>;
    parents: Map<GameObject, GameObject>;
    gameObjects: Set<GameObject>;
    origins: Map<GameObject, BuildOrigin>;
    /** Instance root -> (joined path -> object), for resolvePath. */
    instances: Map<GameObject, Map<string, GameObject>>;
};

export class Scene {
    #registry: Registry;
    #state: SceneState | null = null;
    #initCallback: (scene: Scene) => void | Promise<void> = () => {};
    constructor(registry: Registry) {
        this.#registry = registry;
    }
    /** The scene's state; throws if the scene isn't initialized. */
    get #s(): SceneState {
        if (!this.#state) throw new Error("Scene not initialized");
        return this.#state;
    }
    destroyGameObject(gameObject: GameObject) {
        const s = this.#s;
        if (!s.gameObjects.has(gameObject)) return;
        const children = s.children.get(gameObject);
        if (children) {
            for (const child of Array.from(children)) {
                this.destroyGameObject(child);
            }
        }
        s.children.delete(gameObject);
        const parent = s.parents.get(gameObject);
        if (parent) s.children.get(parent)?.delete(gameObject);
        s.parents.delete(gameObject);
        const origin = s.origins.get(gameObject);
        if (origin) {
            s.instances.get(origin.instanceRoot)?.delete(origin.path.join(PATH_SEPARATOR));
            if (origin.instanceRoot === gameObject) s.instances.delete(gameObject);
            s.origins.delete(gameObject);
        }
        s.gameObjects.delete(gameObject);
        this.#registry.destroyGameObject(gameObject);
    }
    createGameObject(parent?: GameObject) {
        const s = this.#s;
        parent ??= s.root;
        const gameObject = this.#registry.createGameObject();
        s.gameObjects.add(gameObject);
        s.parents.set(gameObject, parent);
        const children = s.children.get(parent);
        if (!children) {
            s.children.set(parent, new Set([gameObject]));
        } else {
            children.add(gameObject);
        }
        return gameObject;
    }
    getChildren(parent: GameObject) {
        return this.#s.children.get(parent) ?? EMPTY_SET;
    }
    query<const R extends readonly ComponentConstructor[]>(typeArray: R) {
        return this.#registry.query(typeArray, this.#s.gameObjects);
    }
    queryComponent<T extends Component>(type: ComponentConstructor<T>) {
        return this.#registry.queryComponent(type, this.#s.gameObjects);
    }
    getParent(gameObject: GameObject): GameObject | null {
        return this.#s.parents.get(gameObject) ?? null;
    }
    /** How this object was built, or undefined if it wasn't built from a blueprint. */
    getOrigin(gameObject: GameObject): BuildOrigin | undefined {
        return this.#s.origins.get(gameObject);
    }
    /**
     * Finds an object inside a blueprint instance by its child path, e.g.
     * "body/wheel" or ["body", "wheel"]. "" or [] is the instance root itself.
     */
    resolvePath(instanceRoot: GameObject, path: string | readonly string[]): GameObject | undefined {
        const key = typeof path === "string" ? path : path.join(PATH_SEPARATOR);
        return this.#s.instances.get(instanceRoot)?.get(key);
    }
    /** Builds a blueprint and its children. Each call creates a new instance. */
    build<C extends Component>(blueprint: Blueprint<C>, parent?: GameObject): GameObject<C> {
        return this.#buildNode(blueprint, parent ?? this.#s.root, null, []);
    }
    #buildNode<C extends Component>(blueprint: Blueprint<C>, parent: GameObject, instanceRoot: GameObject | null, path: string[]): GameObject<C> {
        const s = this.#s;
        const gameObject = this.createGameObject(parent);
        const root = instanceRoot ?? gameObject;
        s.origins.set(gameObject, { blueprint, instanceRoot: root, path });
        let index = s.instances.get(root);
        if (!index) {
            index = new Map();
            s.instances.set(root, index);
        }
        index.set(path.join(PATH_SEPARATOR), gameObject);

        blueprint.build(gameObject);
        for (const [key, childBlueprint] of blueprint.childEntries()) {
            this.#buildNode(childBlueprint, gameObject, root, [...path, key]);
        }
        return gameObject as GameObject<any>;
    }
    destroy() {
        const s = this.#state;
        if (!s) return;
        for (const gameObject of s.gameObjects) {
            this.#registry.destroyGameObject(gameObject);
        }
        this.#registry.destroyGameObject(s.root);
        this.#state = null;
    }
    onInit(callback: (scene: Scene) => void | Promise<void>) {
        this.#initCallback = callback;
    }
    async init() {
        if (this.#state) return;
        // Set before running the callback so it can build into the scene.
        this.#state = {
            root: this.#registry.createGameObject(),
            gameObjects: new Set(),
            children: new Map(),
            parents: new Map(),
            origins: new Map(),
            instances: new Map(),
        };
        return this.#initCallback(this);
    }
    get root() {
        return this.#state?.root ?? null;
    }
    /**
     * Shallow copy: shares this scene's registry and onInit callback.
     * The copy always starts uninitialized; this scene's state (if any) is not copied.
     */
    copy(): Scene {
        const scene = new Scene(this.#registry);
        scene.#initCallback = this.#initCallback;
        return scene;
    }
}

export type ReadonlyScene = {
    query<const R extends readonly ComponentConstructor[]>(typeArray: R): GameObject<QueryResultType<R>>[];
    queryComponent<T extends Component>(type: ComponentConstructor<T>): { gameObject: GameObject, component: T }[];
    getChildren(parent: GameObject): Set<GameObject>;
    getParent(gameObject: GameObject): GameObject | null;
    getOrigin(gameObject: GameObject): BuildOrigin | undefined;
    resolvePath(instanceRoot: GameObject, path: string | readonly string[]): GameObject | undefined;
}