import {GameObject, Process} from "../../model/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {DynamicsProcess} from "./dynamics-process.js";
import {CollisionEvent, CollisionProcess} from "./collision-process.js";
import {ResolutionProcess} from "./resolution-process.js";
import {FrameEventStore} from "../../events.js";
import {TransformProcess} from "../../core/index.js";
import {BoundingHierarchyProcess} from "./bounding-hierarchy-process.js";
import {BoundingHierarchy, type BoundingHierarchyNode} from "./bounding-hierarchy.js";
import {Collider} from "./collider-component.js";
import {PhysicsBody} from "./physics-body-component.js";

export type PhysicsContext = {
    staticBoundingHierarchy: BoundingHierarchy;
    dynamicBoundingHierarchy: BoundingHierarchy;
    gameObjectNodeMap: Map<GameObject, BoundingHierarchyNode>;
    colliders: GameObject[];
    bodies: GameObject[];
} & InstanceContext;


export class PhysicsProcess extends Process {
    static SUB_STEP_SIZE: number = 0.25;
    #dynamicProcess: DynamicsProcess;
    #collisionProcess: CollisionProcess;
    #resolutionProcess: ResolutionProcess;
    #transformProcess: TransformProcess;
    #boundingHierarchyProcess: BoundingHierarchyProcess;
    #staticBoundingHierarchy: BoundingHierarchy;
    #dynamicBoundingHierarchy: BoundingHierarchy;
    #gameObjectNodeMap: Map<GameObject, BoundingHierarchyNode>;
    #residualTime: number = 0;
    constructor(...args: ConstructorParameters<typeof Process>) {
        super(...args);
        this.#dynamicProcess = new DynamicsProcess(...args);
        this.#collisionProcess = new CollisionProcess(...args);
        this.#resolutionProcess = new ResolutionProcess(...args);
        this.#transformProcess = new TransformProcess(...args);
        this.#boundingHierarchyProcess = new BoundingHierarchyProcess(...args);
        this.#staticBoundingHierarchy = new BoundingHierarchy();
        // Pad moving leaves by ~4 substeps of travel so they aren't reinserted every substep.
        this.#dynamicBoundingHierarchy = new BoundingHierarchy({
            lookahead: 4 * PhysicsProcess.SUB_STEP_SIZE,
        });
        this.#gameObjectNodeMap = new Map();
    }
    init() {
        // Instance only inits PhysicsProcess itself, so init the inner processes here.
        this.#dynamicProcess.init();
        this.#collisionProcess.init();
        this.#resolutionProcess.init();
        this.#boundingHierarchyProcess.init();
        this.#transformProcess.init();
    }

    update(ctx: InstanceContext) {
        const colliders = ctx.scene.query([Collider]);
        const bodies = ctx.scene.query([PhysicsBody]);
        const collisionKey = (a: GameObject, b: GameObject) => {
            const idA = a.uuid.id;
            const idB = b.uuid.id;
            return `${Math.min(idA,idB)},${Math.max(idA,idB)}`;
        };
        const collisionPairs: Set<string> = new Set();
        this.#residualTime += ctx.dt;
        while (this.#residualTime >= PhysicsProcess.SUB_STEP_SIZE) {
            const subCtx = {
                ...ctx,
                dt: PhysicsProcess.SUB_STEP_SIZE,
                events: new FrameEventStore(),
                staticBoundingHierarchy: this.#staticBoundingHierarchy,
                dynamicBoundingHierarchy: this.#dynamicBoundingHierarchy,
                gameObjectNodeMap: this.#gameObjectNodeMap,
                colliders, bodies
            };
            this.#dynamicProcess.update(subCtx);
            this.#transformProcess.update(subCtx);
            this.#boundingHierarchyProcess.update(subCtx);
            this.#collisionProcess.update(subCtx);
            this.#resolutionProcess.update(subCtx);
            for (const collisionEvent of subCtx.events.get(CollisionEvent)) {
                const key = collisionKey(collisionEvent.a, collisionEvent.b);
                if (collisionPairs.has(key)) continue;
                collisionPairs.add(key);
                ctx.events.post(collisionEvent);
            }

            this.#residualTime -= PhysicsProcess.SUB_STEP_SIZE;
        }
    }
}