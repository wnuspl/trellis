import { describe, expect, it } from "vitest";
import {
    BoundingHierarchy,
    type BoundingHierarchyNode,
    overlaps,
} from "./bounding-hierarchy.js";
import { type AABB, BoxCollider, CircleCollider, Collider } from "./collider-component.js";
import { PhysicsBody } from "./physics-body-component.js";
import { Vector2 } from "../../utils/index.js";
import type { GameObject } from "../../model/index.js";

function aabb(minX: number, minY: number, maxX: number, maxY: number): AABB {
    return { minX, minY, maxX, maxY };
}

function node(minX: number, minY: number, maxX: number, maxY: number): BoundingHierarchyNode {
    return { bounds: aabb(minX, minY, maxX, maxY), object: null };
}

const everything = aabb(-1e9, -1e9, 1e9, 1e9);
const box = (w: number, h: number) => new BoxCollider(new Vector2(w, h));

// Just enough of a GameObject for the hierarchy: a Collider component, an
// identity world transform at (x, y), and a PhysicsBody if `velocity` is given.
// Move it by assigning `worldTransform.worldPosition`.
function fakeObject(collider: Collider | null, x = 0, y = 0, velocity?: Vector2): GameObject {
    const body = velocity ? new PhysicsBody({ velocity }) : undefined;
    return {
        get: (type: unknown) => (type === Collider ? (collider ?? undefined) : type === PhysicsBody ? body : undefined),
        worldTransform: {
            worldPosition: new Vector2(x, y),
            worldRotation: 0,
            worldScale: new Vector2(1, 1),
        },
    } as unknown as GameObject;
}

function moveTo(go: GameObject, x: number, y: number) {
    go.worldTransform.worldPosition = new Vector2(x, y);
}

function setWorldScale(go: GameObject, x: number, y: number) {
    go.worldTransform.worldScale = new Vector2(x, y);
}

function allLeaves(tree: BoundingHierarchy) {
    return new Set(tree.query(everything));
}

// Deterministic PRNG (mulberry32) so failures are reproducible
function rng(seed: number) {
    return () => {
        seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe("BoundingHierarchy", () => {
    it("removing the only node empties the tree", () => {
        const tree = new BoundingHierarchy();
        const a = node(0, 0, 1, 1);
        tree.add(a);
        tree.remove(a);
        expect(allLeaves(tree)).toEqual(new Set());
    });

    it("removing a node not in the tree is a no-op", () => {
        const tree = new BoundingHierarchy();
        const a = node(0, 0, 1, 1);
        tree.add(a);
        tree.remove(node(4, 0, 5, 1));
        expect(allLeaves(tree)).toEqual(new Set([a]));
    });

    it("stays consistent under random insert / remove / adjust", () => {
        const rand = rng(1234);
        const rnd = (lo: number, hi: number) => lo + rand() * (hi - lo);
        const tree = new BoundingHierarchy(1);
        const live = new Set<BoundingHierarchyNode>();

        const check = () => {
            expect(allLeaves(tree)).toEqual(live);
            const x = rnd(-100, 100), y = rnd(-100, 100);
            const q = aabb(x, y, x + rnd(1, 40), y + rnd(1, 40));
            const expected = [...live].filter(n => overlaps(q, n.bounds));
            expect(new Set(tree.query(q))).toEqual(new Set(expected));
        };

        for (let i = 0; i < 2000; i++) {
            const roll = rand();
            const arr = [...live];
            if (roll < 0.5 || arr.length === 0) {
                const go = fakeObject(box(rnd(0.5, 10), rnd(0.5, 10)), rnd(-100, 100), rnd(-100, 100));
                live.add(tree.insert(go, rand() < 0.3)!);
            } else if (roll < 0.75) {
                const n = arr[Math.floor(rand() * arr.length)]!;
                tree.remove(n);
                live.delete(n);
            } else {
                const n = arr[Math.floor(rand() * arr.length)]!;
                const go = n.object!.gameObject;
                const p = go.worldTransform.worldPosition;
                moveTo(go, p.x + rnd(-5, 5), p.y + rnd(-5, 5));
                tree.adjust(n);
            }

            if (i % 50 === 0) check();
        }
        check();
    });

    describe("insert", () => {
        it("creates a leaf carrying the object and its collider shape", () => {
            const tree = new BoundingHierarchy();
            const shape = box(2, 4);
            const go = fakeObject(shape, 10, 10);
            const leaf = tree.insert(go, true)!;

            expect(leaf.object!.gameObject).toBe(go);
            expect(leaf.object!.collider).toBe(shape);
            expect(leaf.object!.static).toBe(true);
            expect(leaf.bounds).toEqual(aabb(9, 8, 11, 12));
            expect(allLeaves(tree)).toEqual(new Set([leaf]));
        });

        it("returns null and adds nothing when the object has no collider", () => {
            const tree = new BoundingHierarchy();
            expect(tree.insert(fakeObject(null), true)).toBeNull();
            expect(allLeaves(tree)).toEqual(new Set());
        });

        it("scales box colliders by the world scale", () => {
            const tree = new BoundingHierarchy();
            const go = fakeObject(box(2, 4));
            setWorldScale(go, 3, 2);
            const leaf = tree.insert(go, true)!;
            expect(leaf.bounds).toEqual(aabb(-3, -4, 3, 4));
        });

        it("scales circle colliders by the larger world scale axis", () => {
            const tree = new BoundingHierarchy();
            const go = fakeObject(new CircleCollider(1), 10, 0);
            setWorldScale(go, 2, 3);
            const leaf = tree.insert(go, true)!;
            expect(leaf.bounds).toEqual(aabb(7, -3, 13, 3));
        });

        it("rotates boxes by the world rotation", () => {
            const tree = new BoundingHierarchy();
            const go = fakeObject(box(4, 2));
            go.worldTransform.worldRotation = Math.PI / 2;
            const leaf = tree.insert(go, true)!;
            expect(leaf.bounds.minX).toBeCloseTo(-1);
            expect(leaf.bounds.maxX).toBeCloseTo(1);
            expect(leaf.bounds.minY).toBeCloseTo(-2);
            expect(leaf.bounds.maxY).toBeCloseTo(2);
        });
    });

    describe("margin", () => {
        const sizeOnly = { sizeFactor: 0.25, minMargin: 0, maxMargin: 100, lookahead: 0 };
        const velocityOnly = { sizeFactor: 0, minMargin: 0, maxMargin: 0, lookahead: 2 };

        it("pads by a fraction of the larger side", () => {
            const tree = new BoundingHierarchy(sizeOnly);
            const leaf = tree.insert(fakeObject(box(4, 2)), false)!;
            expect(leaf.bounds).toEqual(aabb(-3, -2, 3, 2));
        });

        it("clamps the size padding to [minMargin, maxMargin]", () => {
            const small = new BoundingHierarchy({ ...sizeOnly, sizeFactor: 0.1, minMargin: 1 });
            expect(small.insert(fakeObject(box(2, 2)), false)!.bounds).toEqual(aabb(-2, -2, 2, 2));

            const large = new BoundingHierarchy({ ...sizeOnly, maxMargin: 2 });
            expect(large.insert(fakeObject(box(100, 100)), false)!.bounds).toEqual(aabb(-52, -52, 52, 52));
        });

        it("stretches only toward the direction of travel", () => {
            const tree = new BoundingHierarchy(velocityOnly);
            const leaf = tree.insert(fakeObject(box(2, 2), 0, 0, new Vector2(3, -1)), false)!;
            expect(leaf.bounds).toEqual(aabb(-1, -3, 7, 1));
        });

        it("never pads static leaves, on insert or reinsert", () => {
            const tree = new BoundingHierarchy({ ...sizeOnly, lookahead: 5 });
            const go = fakeObject(box(2, 2), 0, 0, new Vector2(3, 3));
            const leaf = tree.insert(go, true)!;
            expect(leaf.bounds).toEqual(aabb(-1, -1, 1, 1));

            moveTo(go, 10, 0);
            expect(tree.adjust(leaf)).toBe(true);
            expect(leaf.bounds).toEqual(aabb(9, -1, 11, 1));
        });

        it("adjust re-pads using the current velocity", () => {
            const tree = new BoundingHierarchy({ ...velocityOnly, lookahead: 1 });
            const go = fakeObject(box(2, 2), 0, 0, new Vector2(0, -4));
            const leaf = tree.insert(go, false)!;
            expect(leaf.bounds).toEqual(aabb(-1, -5, 1, 1));

            moveTo(go, 0, -10);
            expect(tree.adjust(leaf)).toBe(true);
            expect(leaf.bounds).toEqual(aabb(-1, -15, 1, -9));
        });
    });

    describe("adjust", () => {
        it("does nothing while the object stays inside its fat box", () => {
            const tree = new BoundingHierarchy(2);
            const go = fakeObject(box(2, 2));
            const leaf = tree.insert(go, false)!;
            const before = { ...leaf.bounds };

            moveTo(go, 1.5, -1.5);
            expect(tree.adjust(leaf)).toBe(false);
            expect(leaf.bounds).toEqual(before);
        });

        it("reinserts with fresh fat bounds once the object leaves its box", () => {
            const tree = new BoundingHierarchy(2);
            const go = fakeObject(box(2, 2));
            const leaf = tree.insert(go, false)!;
            const other = tree.insert(fakeObject(box(2, 2), -20, 0), true)!;

            moveTo(go, 20, 10);
            expect(tree.adjust(leaf)).toBe(true);
            expect(leaf.bounds).toEqual(aabb(17, 7, 23, 13));
            expect(tree.query(aabb(-1, -1, 1, 1))).toEqual([]);
            expect(allLeaves(tree)).toEqual(new Set([leaf, other]));
        });

        it("reinserts when the world scale grows past the fat box", () => {
            const tree = new BoundingHierarchy(1);
            const go = fakeObject(box(2, 2));
            const leaf = tree.insert(go, false)!;

            setWorldScale(go, 5, 5);
            expect(tree.adjust(leaf)).toBe(true);
            expect(leaf.bounds).toEqual(aabb(-6, -6, 6, 6));
        });
    });
});

describe("BoundingHierarchy.query", () => {
    it("returns nothing for an empty tree", () => {
        const tree = new BoundingHierarchy();
        expect(tree.query(aabb(0, 0, 10, 10))).toEqual([]);
    });

    it("does not count boxes that only touch at an edge", () => {
        const tree = new BoundingHierarchy();
        tree.add(node(0, 0, 2, 2));
        tree.add(node(10, 10, 12, 12));
        expect(tree.query(aabb(2, 0, 4, 2))).toEqual([]);
    });

    it("matches a brute-force overlap scan", () => {
        const rand = rng(42);
        const rnd = (lo: number, hi: number) => lo + rand() * (hi - lo);
        const randomBox = (size: number) => {
            const x = rnd(-100, 100), y = rnd(-100, 100);
            return node(x, y, x + rnd(0.5, size), y + rnd(0.5, size));
        };

        const tree = new BoundingHierarchy();
        const all = Array.from({ length: 300 }, () => randomBox(10));
        for (const n of all) tree.add(n);

        for (let i = 0; i < 100; i++) {
            const q = randomBox(40);
            const expected = all.filter(n => overlaps(q.bounds, n.bounds));
            const hits = tree.query(q.bounds);
            expect(hits).toHaveLength(expected.length);
            expect(new Set(hits)).toEqual(new Set(expected));
        }
    });
});
