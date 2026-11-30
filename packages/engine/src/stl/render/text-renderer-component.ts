import {RendererComponent, type RendererConfig} from "./renderer-component.js";
import type {TextStyle} from "../../pixijs/world-text.js";

export class TextRendererComponent extends RendererComponent {
    #content: string;
    #style: TextStyle;
    constructor(config: RendererConfig & {content: string, style?: TextStyle}) {
        super(config);
        this.#content = config.content;
        this.#style = config.style ?? {
            fill: "#ffffff",
            fontFamily: "Courier New",
            fontSize: 24
        };
    }
    set content(value: string) {
        this.#content = value;
        this.tracker.record();
    }
    get content() {
        return this.#content;
    }
    get style() {
        return this.#style;
    }
}
