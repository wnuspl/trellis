import { Process } from "../../model/process.js";
import { SpriteRenderer } from "./sprite-renderer-component.js";
import {Transform} from "../../core/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {WorldGraphics, WorldSprite} from "../../pixijs/index.js";
import  {type GameObject} from "../../model/index.js";
import {RenderProcess} from "./render-process.js";
import {GraphicsRenderer} from "./graphics-renderer-component.js";

export class GraphicsRenderProcess extends RenderProcess<GraphicsRenderer, WorldGraphics> {
    componentType = GraphicsRenderer;
    render(gameObject: GameObject<GraphicsRenderer>): WorldGraphics {
        const graphicsRenderer = gameObject.get(GraphicsRenderer);

        return new WorldGraphics();
    }
    sync(gameObject: GameObject<GraphicsRenderer>, object: WorldGraphics) {
        const graphicsRenderer = gameObject.get(GraphicsRenderer);
        object.clear();
        object.pixelSize = graphicsRenderer.pixelSize;
        object.addAlpha(graphicsRenderer.opacity);
        for (const shape of graphicsRenderer.shapes) {
            switch (shape.type) {
                case "circle": object.addCircle(shape); break;
                case "line": object.addLine(shape); break;
                case "polygon": object.addPolygon(shape); break;
                case "rect": object.addRect(shape); break;
            }
        }
        object.endDraw();
    }
}
