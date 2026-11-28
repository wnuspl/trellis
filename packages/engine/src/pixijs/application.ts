import {Application, Assets, Sprite, type Renderer, Container} from 'pixi.js';
import {WorldSprite} from "./world-sprite.js";
import {Camera} from "./camera.js";
import {Vector2} from "../utils/index.js";
import type {Viewport} from "./viewport.js";
import {DefaultViewport} from "../instance/instance-config.js";
import {WorldObject} from "./world-object.js";

export class PixiApplication {
    #app: Application<Renderer> | null;
    #world: Container;
    camera: Camera;
    backgroundColor: string = "#4e4e5e";
    viewport: Viewport = DefaultViewport;
    #isInitializing: boolean;
    constructor() {
        this.#app = null;
        this.#world = new Container();
        this.#isInitializing = false;
        this.camera = new Camera();
    }
    async init(mount: HTMLElement) {
        if (this.#app || this.#isInitializing) return;

        try {
            this.#isInitializing = true;
            this.#app = new Application();
            await this.#app.init({
                background: this.backgroundColor,
                resizeTo: mount,
                resolution: devicePixelRatio,
                autoDensity: true,
                // roundPixels: true,
            });
            mount.appendChild(this.#app.canvas);
            // Enlarge a low-resolution canvas with hard pixels (see Viewport.pixelSize).
            this.#app.canvas.style.imageRendering = "pixelated";
            this.#app.stage.addChild(this.#world);
        } finally {
            this.#isInitializing = false;
        }
    }
    syncCamera() {
        if (!this.#app || this.#isInitializing) return;
        const centerX = this.#app.screen.width / 2;
        const centerY = this.#app.screen.height / 2;

        this.camera.baseScale = this.viewport.scale(
            this.#app.screen.width,
            this.#app.screen.height
        );
        const resolution = this.viewport.resolution(this.camera.baseScale);
        if (this.#app.renderer.resolution !== resolution) {
            this.#app.renderer.resize(this.#app.screen.width, this.#app.screen.height, resolution);
        }

        this.#world.x = centerX - this.camera.position.x * this.camera.zoom;
        this.#world.y = centerY + this.camera.position.y * this.camera.zoom; // world space is y-up, render space is y-down
        this.#world.scale = this.camera.zoom * this.camera.baseScale;
    }

    onTick(callback: (deltaTime: number) => void) {
        if (!this.#app || this.#isInitializing) {
            console.error("Pixi app is not initialized.");
            return;
        }

        this.#app.ticker.add((time) => callback(time.deltaTime));
    }

    add(object: WorldObject | Container) {
        if (!this.#app || this.#isInitializing) {
            console.error("Pixi app is not initialized.");
            return;
        }
        if (object instanceof WorldObject) {
            this.#world.addChild(object.container());
        } else {
            this.#world.addChild(object);
        }

    }

    destroy(): void {
        if (!this.#app) return;
        
        this.#app.destroy(true, {
            children: true,
            texture: true,
            context: true
        });
        
        this.#app = null;
    }
}