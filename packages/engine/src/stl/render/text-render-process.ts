import {RenderProcess} from "./render-process.js";
import {SpriteRenderer} from "./sprite-renderer-component.js";
import {WorldSprite} from "../../pixijs/index.js";
import type {GameObject} from "../../model/index.js";
import {TextRendererComponent} from "./text-renderer-component.js";
import {WorldText} from "../../pixijs/world-text.js";

export class TextRenderProcess extends RenderProcess<TextRendererComponent, WorldText> {
    componentType = TextRendererComponent;
    render(gameObject: GameObject, component: TextRendererComponent): WorldText {
        return new WorldText(component.content, component.style, component.z);
    }
    sync(gameObject: GameObject, component: TextRendererComponent, object: WorldText) {
        object.content = component.content;
    }
    postTransform(gameObject: GameObject, component: TextRendererComponent, object: WorldText) {
        object.container().scale.x *= component.scale.x;
        object.container().scale.y *= component.scale.y;
    }
}
