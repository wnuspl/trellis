import {WorldObject} from "./world-object.js";
import {Text} from 'pixi.js';


export type TextStyle = {
    fontFamily: string,
    fontSize: number,
    fill: string,
};

export class WorldText extends WorldObject<Text> {
    constructor(content: string, style: TextStyle, z: number) {
        super(new Text({
            text: content,
            style: style,
        }));
        this.displayObject.zIndex = z;
        this.displayObject.anchor.set(0.5,0.5);
    }
    set content(value: string) {
        this.displayObject.text = value;
    }
}