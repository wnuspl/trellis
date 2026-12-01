import { Process } from "../../model/process.js";
import { SpriteRenderer } from "./sprite-renderer-component.js";
import {Transform} from "../../core/index.js";
import type {InstanceContext} from "../../instance/index.js";
import {WorldSprite} from "../../pixijs/index.js";
import  {type GameObject} from "../../model/index.js";
import {RenderProcess} from "./render-process.js";

export class SpriteRenderProcess extends RenderProcess<SpriteRenderer, WorldSprite> {
    componentType = SpriteRenderer;
    render(gameObject: GameObject, component: SpriteRenderer): WorldSprite {
        const textureAlias = component.textureAlias;

        const texture = this.assetManager.get(textureAlias);
        return new WorldSprite(texture, component.z);
    }
    sync(gameObject: GameObject, component: SpriteRenderer, object: WorldSprite) {
        object.texture = this.assetManager.get(component.textureAlias);
        object.addAlpha(component.opacity);
    }
    postTransform(gameObject: GameObject, component: SpriteRenderer, object: WorldSprite) {
        object.container().scale.x *= component.scale.x;
        object.container().scale.y *= component.scale.y;
    }
}
