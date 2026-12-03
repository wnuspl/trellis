import type {BaseComponents, GameObject} from "./game-object.js";
import type {Component} from "./component.js";

/**
 * Child blueprints, either named or listed. Names are how scene files address
 * a child, so prefer a record: list positions ("0", "1", ...) change when the
 * list is reordered.
 */
export type BlueprintChildren = Blueprint[] | Record<string, Blueprint>;

export const PATH_SEPARATOR = "/";

export class Blueprint<in C extends Component = BaseComponents> {
    readonly build: (gameObject: GameObject) => GameObject<C>;
    // readonly children: () => BlueprintChildren = () => [],
    constructor(
        build: (gameObject: GameObject) => GameObject<C> | void = () => {},
        readonly children: () => BlueprintChildren = () => [],
    ) {
        this.build = (gameObject: GameObject) => { build(gameObject); return gameObject as unknown as GameObject<C> };
    }
    childEntries(): [string, Blueprint][] {
        const children = this.children();
        const entries: [string, Blueprint][] = Array.isArray(children)
            ? children.map((child, index) => [String(index), child])
            : Object.entries(children);
        return entries.filter(([key, child]) => {
            if (key === "" || key.includes(PATH_SEPARATOR)) {
                console.error(`Blueprint child name "${key}" can't be empty or contain "${PATH_SEPARATOR}" (ignoring)`);
                return false;
            }
            return true;
        });
    }
}
