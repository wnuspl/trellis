import {RenderProcess} from "./render-process.js";
import {SpriteRenderer} from "./sprite-renderer-component.js";
import {WorldSprite} from "../../pixijs/index.js";
import type {GameObject} from "../../model/index.js";
import {TextRendererComponent} from "./text-renderer-component.js";
import {WorldText} from "../../pixijs/world-text.js";

export class TextRenderProcess extends RenderProcess<TextRendererComponent, WorldText> {
    componentType = TextRendererComponent;
    render(gameObject: GameObject<TextRendererComponent>): WorldText {
        const textRenderer = gameObject.get(TextRendererComponent);

        return new WorldText(textRenderer.content, textRenderer.style, textRenderer.z);
    }
    sync(gameObject: GameObject<TextRendererComponent>, object: WorldText) {
        const textRenderer = gameObject.get(TextRendererComponent);
        object.content = textRenderer.content;
    }
    postTransform(gameObject: GameObject<TextRendererComponent>, object: WorldText) {
        const textRenderer = gameObject.get(TextRendererComponent);
        object.container().scale.x *= textRenderer.scale.x;
        object.container().scale.y *= textRenderer.scale.y;
    }
}
