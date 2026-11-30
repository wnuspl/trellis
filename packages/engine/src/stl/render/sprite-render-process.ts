import { Process } from "../../model/process.js";
import { SpriteRenderer } from "./sprite-renderer-component.js";
import {Transform} from "../../core/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {WorldSprite} from "../../pixijs/index.js";
import  {type GameObject} from "../../model/index.js";
import {RenderProcess} from "./render-process.js";

export class SpriteRenderProcess extends RenderProcess<SpriteRenderer, WorldSprite> {
    componentType = SpriteRenderer;
    render(gameObject: GameObject<SpriteRenderer>): WorldSprite {
        const spriteRenderer = gameObject.get(SpriteRenderer);
        const textureAlias = spriteRenderer.textureAlias;

        const texture = this.assetManager.get(textureAlias);
        return new WorldSprite(texture, spriteRenderer.z);
    }
    sync(gameObject: GameObject<SpriteRenderer>, object: WorldSprite) {
        const spriteRenderer = gameObject.get(SpriteRenderer);
        object.texture = this.assetManager.get(spriteRenderer.textureAlias);
        object.addAlpha(spriteRenderer.opacity);
    }
    postTransform(gameObject: GameObject<SpriteRenderer>, object: WorldSprite) {
        const spriteRenderer = gameObject.get(SpriteRenderer);
        object.container().scale.x *= spriteRenderer.scale.x;
        object.container().scale.y *= spriteRenderer.scale.y;
    }
}
