import {Vector2} from "../utils/index.js";
import {Viewport} from "../pixijs/viewport.js";
import type {AssetEntry} from "../pixijs/asset-manager.js";


export type InstanceConfig = {
    assets: AssetEntry[],
    backgroundColor: string,
    viewport: Viewport,
    timeScale: number
};

export const DefaultViewport: Viewport = new Viewport(
    new Vector2(1080, 720),
    "fit"
);

export const DefaultInstanceConfig = {
    assets: [],
    backgroundColor: "#20202e",
    viewport: DefaultViewport,
    timeScale: 1,
};
