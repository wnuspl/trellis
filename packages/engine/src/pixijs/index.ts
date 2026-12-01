export { PixiApplication } from './application.js';
export { PixiAssetManager, type PixiAssetEntry, type PrescaleFactor } from './asset-manager.js';

export { WorldObject } from "./world-object.js";
export { WorldSprite } from "./world-sprite.js";
export { WorldGraphics } from "./world-graphics.js";


import {TextureStyle} from "pixi.js";

TextureStyle.defaultOptions.scaleMode = 'nearest';


export { Camera } from "./camera.js";

export { Viewport } from "./viewport.js";