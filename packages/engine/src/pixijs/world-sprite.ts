import {Sprite, type Texture} from "pixi.js";
import {WorldObject} from "./world-object.js";

export class WorldSprite extends WorldObject<Sprite> {
    constructor(texture: Texture, z: number) {
        super(new Sprite(texture));
        this.displayObject.zIndex = z;
        this.displayObject.anchor.set(0.5,0.5);
    }
    set texture(texture: Texture) {
        this.displayObject.texture = texture;
    }
    get sprite() {
        return this.displayObject;
    }
}
