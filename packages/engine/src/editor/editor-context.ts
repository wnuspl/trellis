import {GameObject} from "../model/index.js";
import {SceneLoader} from "../stl/index.js";

export type EditorContext = {
    selected: GameObject[];
    mode: "position" | "scale" | "rotation";
    sceneLoader: SceneLoader;
    scenePath: string;
    showScreenSize: boolean;
}