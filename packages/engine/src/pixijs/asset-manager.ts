import {Assets, CanvasSource, Texture} from "pixi.js";
import type {AssetEntry, AssetManager} from "../instance/index.js";

/**
 * Powers of 2, so every mipmap level of a prescaled texture is still a
 * whole-number copy of the source (8x -> 4x -> 2x -> 1x) with clean blocks.
 */
export type PrescaleFactor = 2 | 4 | 8 | 16;

/**
 * A file to load. A plain string is the file's path. The object form adds
 * options:
 * - `alias`: the name to look it up by (default: the file name without folders).
 * - `prescale`: for pixel art that rotates. See {@link prescaleTexture}.
 */

export type PixiAssetEntry = AssetEntry & {
    prescale?: PrescaleFactor;
};

export class PixiAssetManager implements AssetManager {
    #textures = new Map<string, Texture>();

    async load(entries: PixiAssetEntry[]) {
        await Promise.all(entries.map(async (entry) => {
            const { src, alias = src.split("/").pop()!, prescale } =
                typeof entry === "string" ? { src: entry } : entry;
            let texture = await Assets.load<Texture>(src);
            if (prescale) texture = prescaleTexture(texture, prescale);
            if (this.#textures.has(alias)) console.warn(`Asset alias "${alias}" is used twice; ${src} replaces the first.`);
            this.#textures.set(alias, texture);
        }));
    }

    get(alias: string): Texture {
        const texture = this.#textures.get(alias);
        if (!texture) {
            throw new Error(`No asset "${alias}". Loaded: ${[...this.#textures.keys()].join(", ")}`);
        }
        return texture;
    }
}

/**
 * Nearest-neighbor filtering keeps pixel art crisp when it's axis-aligned, but
 * rotated pixels get jagged, crawling edges. This redraws the texture `factor`
 * times larger with hard edges, then samples it with linear filtering: inside
 * each source pixel neighboring texels match, so blending only softens the
 * thin boundary between source pixels. `resolution: factor` keeps the texture
 * reporting its original size, so sprites don't grow.
 *
 * Pick `factor` at least as large as the biggest on-screen scale the art is
 * drawn at (screen pixels per source pixel, including zoom). When it's drawn
 * smaller than the prescaled size, mipmaps pick a level with about one texel
 * per screen pixel, so the softened edge stays about one pixel wide instead
 * of aliasing.
 */
function prescaleTexture(texture: Texture, factor: PrescaleFactor): Texture {
    const source = texture.source;
    const canvas = document.createElement("canvas");
    canvas.width = source.pixelWidth * factor;
    canvas.height = source.pixelHeight * factor;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source.resource as CanvasImageSource, 0, 0, canvas.width, canvas.height);
    return new Texture({
        source: new CanvasSource({
            resource: canvas,
            resolution: factor,
            scaleMode: "linear",
            // When drawn smaller than the prescaled size, sample a level with about
            // one texel per screen pixel; without this the edges alias again.
            autoGenerateMipmaps: true,
        }),
    });
}
