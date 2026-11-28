import {markModification} from "../../tracked.js";
import {RendererComponent, type RendererConfig} from "./renderer-component.js";

export class SpriteRenderer extends RendererComponent {
    #textureAlias: string;
    constructor(config: RendererConfig & {textureAlias: string}) {
        super(config);
        this.#textureAlias = config.textureAlias;
    }
    set textureAlias(alias: string) {
        if (this.#textureAlias !== alias) markModification(this);
        this.#textureAlias = alias;
    }
    get textureAlias() {
        return this.#textureAlias;
    }
}
