import type {Camera, Viewport, WorldObject} from "../pixijs/index.js";

export type DisplayConfig = {
    backgroundColor: string,
    viewport: Viewport,
}

export interface Display {
    add(object: WorldObject): void;
    remove(object: WorldObject): void;
    destroy(): void;
    init(mount: HTMLElement | undefined, config: DisplayConfig): Promise<void>;
    render(camera: Camera): void;
}

export class DummyDisplay implements Display {
    add(object: WorldObject): void {}
    remove(object: WorldObject): void {}
    destroy(): void {}
    async init(mount: HTMLElement | undefined, config: DisplayConfig): Promise<void> {}
    render(camera: Camera): void {}
}