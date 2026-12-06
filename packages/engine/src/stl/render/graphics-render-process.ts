import {WorldGraphics} from "../../pixijs/index.js";
import {type GameObject} from "../../model/index.js";
import {RenderProcess} from "./render-process.js";
import {GraphicsRenderer} from "./graphics-renderer-component.js";

export class GraphicsRenderProcess extends RenderProcess<GraphicsRenderer, WorldGraphics> {
    componentType = GraphicsRenderer;
    render(gameObject: GameObject, component: GraphicsRenderer): WorldGraphics {
        return new WorldGraphics();
    }
    // Cheap when little changed: WorldGraphics compares per-shape versions and
    // only redraws or moves the shapes that changed. Opacity never redraws.
    sync(gameObject: GameObject, component: GraphicsRenderer, object: WorldGraphics) {
        object.pixelSize = component.pixelSize;
        object.addAlpha(component.opacity);
        object.update(component.shapes);
    }
}
