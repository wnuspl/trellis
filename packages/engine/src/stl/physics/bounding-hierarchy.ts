
import {Vector2} from "../../utils/index.js";
import {type AABB, Collider, WorldCollider} from "./collider-component.js";
import {GameObject} from "../../model/index.js";
import {PhysicsBody} from "./physics-body-component.js";


export type BoundingHierarchyNode = {
    bounds: AABB;
    object: null | {          // null for internal nodes
        gameObject: GameObject;
        collider: Collider;
        worldCollider: WorldCollider;
        static: boolean;
    };
};

type Children = { left: BoundingHierarchyNode; right: BoundingHierarchyNode };

/**
 * How much a dynamic leaf's box is padded beyond its tight box. The padding
 * lets the object move a little before it has to be reinserted.
 *
 *   margin = clamp(sizeFactor * size, minMargin, maxMargin)  on every side
 *          + |velocity| * lookahead                            on the side it moves toward
 *
 * `size` is the larger side of the tight box. Velocity comes from the object's
 * PhysicsBody (no body means no velocity padding). Static leaves get no padding.
 */
export type MarginOptions = {
    sizeFactor: number;
    minMargin: number;
    maxMargin: number;
    lookahead: number;
};

export const DEFAULT_MARGIN_OPTIONS: MarginOptions = {
    sizeFactor: 0.25,
    minMargin: 0.05,
    maxMargin: 2,
    lookahead: 1,
};

export class BoundingHierarchy {
    #root: BoundingHierarchyNode | null = null;
    #children = new Map<BoundingHierarchyNode, Children>(); // internal nodes only
    #parent = new Map<BoundingHierarchyNode, BoundingHierarchyNode>();
    #margin: MarginOptions;

    constructor(margin: number | Partial<MarginOptions> = {}) {
        this.#margin = (typeof margin === "number") ?
            { ...DEFAULT_MARGIN_OPTIONS, minMargin: margin, maxMargin: margin } :
            { ...DEFAULT_MARGIN_OPTIONS, ...margin };
    }

    // Create and insert a leaf for a collider at `position`.
    insert(gameObject: GameObject, isStatic: boolean): BoundingHierarchyNode | null {
        const collider = gameObject.get(Collider);
        if (!collider) return null;
        const worldCollider = collider.worldCollider(gameObject.worldTransform);
        const tight = worldCollider.fitAABB();
        const node: BoundingHierarchyNode = {
            bounds: this.#fatten(tight, gameObject, isStatic),
            object: { gameObject, collider, worldCollider, static: isStatic },
        };
        this.add(node);
        return node;
    }

    add(node: BoundingHierarchyNode) {
        if (!this.#root) {
            this.#root = node;
            return;
        }
        this.#add(this.#root, node);
    }

    remove(node: BoundingHierarchyNode) {
        const parent = this.#parent.get(node);
        this.#parent.delete(node);

        // node was the root (only leaf in the tree)
        if (!parent) {
            if (this.#root === node) this.#root = null;
            return;
        }

        // The sibling takes the parent's place; the parent is discarded
        const { left, right } = this.#children.get(parent)!;
        const sibling = left === node ? right : left;
        const grand = this.#parent.get(parent);

        this.#children.delete(parent);
        this.#parent.delete(parent);

        if (!grand) {
            this.#root = sibling;
            this.#parent.delete(sibling);
            return;
        }

        this.#replaceChild(grand, parent, sibling);

        // Ancestors may now be too big; shrink them
        let n: BoundingHierarchyNode | undefined = grand;
        while (n) {
            this.#refit(n);
            n = this.#parent.get(n);
        }
    }

    // Call after a leaf's object moves. Only reinserts when the object
    // has left its fat box. Returns true if the leaf was reinserted.
    adjust(node: BoundingHierarchyNode): boolean {
        if (!node.object) throw new Error("adjust() called on an internal node");

        const { collider, gameObject } = node.object;

        node.object.worldCollider = collider.worldCollider(gameObject.worldTransform);
        const tight = node.object.worldCollider.fitAABB();
        if (contains(node.bounds, tight)) return false;

        this.remove(node);
        node.bounds = this.#fatten(tight, node.object.gameObject, node.object.static);
        this.add(node);
        return true;
    }

    #fatten(tight: AABB, gameObject: GameObject, isStatic: boolean): AABB {
        if (isStatic) return tight;
        const { sizeFactor, minMargin, maxMargin, lookahead } = this.#margin;

        const size = Math.max(tight.maxX - tight.minX, tight.maxY - tight.minY);
        const m = Math.min(maxMargin, Math.max(minMargin, sizeFactor * size));
        const fat = expand(tight, m);

        // Stretch toward where the object is heading, per axis.
        const velocity = lookahead > 0 ? gameObject.get(PhysicsBody)?.velocity : undefined;
        if (velocity) {
            const dx = velocity.x * lookahead;
            const dy = velocity.y * lookahead;
            if (dx < 0) fat.minX += dx; else fat.maxX += dx;
            if (dy < 0) fat.minY += dy; else fat.maxY += dy;
        }
        return fat;
    }

    // TODO: query methods

    #add(root: BoundingHierarchyNode, node: BoundingHierarchyNode) {
        const children = this.#children.get(root);

        // Leaf: the only option is to pair with it
        if (!children) {
            this.#makeParent(root, node);
            return;
        }

        const { left, right } = children;

        const currentUnion = union(root.bounds, node.bounds);
        const leftUnion = union(left.bounds, node.bounds);
        const rightUnion = union(right.bounds, node.bounds);

        // Cost of pairing node with root right here
        const costHere = 2 * perimeter(currentUnion);

        // Growth of root that must be paid no matter which side we go down
        const inherited = 2 * (perimeter(currentUnion) - perimeter(root.bounds));

        // Lower-bound cost of descending into each child
        const leftCost = this.#isLeaf(left)
            ? perimeter(leftUnion) + inherited
            : perimeter(leftUnion) - perimeter(left.bounds) + inherited;

        const rightCost = this.#isLeaf(right)
            ? perimeter(rightUnion) + inherited
            : perimeter(rightUnion) - perimeter(right.bounds) + inherited;

        if (costHere < leftCost && costHere < rightCost) {
            this.#makeParent(root, node);
            return;
        }

        if (leftCost < rightCost) this.#add(left, node);
        else this.#add(right, node);

        // Refit on the way back up: root must now contain the new node
        this.#refit(root);
    }

    // Replace `sibling` with a new parent holding (sibling, node)
    #makeParent(sibling: BoundingHierarchyNode, node: BoundingHierarchyNode) {
        const parent: BoundingHierarchyNode = {
            bounds: union(sibling.bounds, node.bounds),
            object: null,
        };
        const oldParent = this.#parent.get(sibling);

        if (oldParent) this.#replaceChild(oldParent, sibling, parent);
        else this.#root = parent;

        this.#children.set(parent, { left: sibling, right: node });
        this.#parent.set(sibling, parent);
        this.#parent.set(node, parent);
    }

    #replaceChild(parent: BoundingHierarchyNode, oldChild: BoundingHierarchyNode, newChild: BoundingHierarchyNode) {
        const c = this.#children.get(parent)!;
        if (c.left === oldChild) c.left = newChild;
        else c.right = newChild;
        this.#parent.set(newChild, parent);
    }

    #refit(n: BoundingHierarchyNode) {
        const { left, right } = this.#children.get(n)!;
        n.bounds = union(left.bounds, right.bounds);
    }

    #isLeaf(n: BoundingHierarchyNode) {
        return !this.#children.has(n);
    }
    query(bounds: AABB) {
        return this._query(bounds, this.#root);
    }
    _query(bounds: AABB, root: BoundingHierarchyNode | null): BoundingHierarchyNode[] {
        if (!root) return [];

        if (!overlaps(bounds, root.bounds)) return [];

        const children = this.#children.get(root);
        if (!children) return [root];
        return [...this._query(bounds, children.left), ...this._query(bounds, children.right)];
    }
}

export function expand(a: AABB, margin: number): AABB {
    return {
        minX: a.minX - margin, minY: a.minY - margin,
        maxX: a.maxX + margin, maxY: a.maxY + margin,
    };
}

export function union(a: AABB, b: AABB): AABB {
    return {
        minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY),
        maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY),
    };
}

export function perimeter(a: AABB): number {
    return 2 * ((a.maxX - a.minX) + (a.maxY - a.minY));
}

export function overlaps(a: AABB, b: AABB): boolean {
    return a.minX < b.maxX && a.maxX > b.minX
        && a.minY < b.maxY && a.maxY > b.minY;
}

export function contains(outer: AABB, inner: AABB): boolean {
    return outer.minX <= inner.minX && outer.minY <= inner.minY
        && outer.maxX >= inner.maxX && outer.maxY >= inner.maxY;
}

