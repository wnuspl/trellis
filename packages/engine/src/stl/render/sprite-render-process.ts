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
        const sprite = new WorldSprite(texture, spriteRenderer.z);

        this.sync(gameObject, sprite);

        return sprite;
    }
    sync(gameObject: GameObject<SpriteRenderer>, sprite: WorldSprite) {
        const spriteRenderer = gameObject.get(SpriteRenderer);
        sprite.texture = this.assetManager.get(spriteRenderer.textureAlias);
        sprite.applyTransform(gameObject.transform);
        sprite.sprite.scale.x *= spriteRenderer.scale.x;
        sprite.sprite.scale.y *= spriteRenderer.scale.y;
        sprite.addAlpha(spriteRenderer.opacity);
    }
}
