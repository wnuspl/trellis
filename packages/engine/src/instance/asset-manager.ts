import {Texture} from "pixi.js";

export type AssetEntry = string | {
    src: string;
    alias?: string;
};

export interface AssetManager {
    load(entries: AssetEntry[]): Promise<void>;
    get(alias: string): Texture;
}

export class DummyAssetManager implements AssetManager {
    load(entries: AssetEntry[]): Promise<void> {
        return Promise.resolve();
    }
    get(alias: string): Texture {
        return new Texture();
    }
}