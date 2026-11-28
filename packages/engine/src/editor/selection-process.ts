import {Process, type ProcessConfig} from "../model/index.js";
import type {InstanceContext} from "../instance/index.js";
import type {EditorContext} from "./editor-context.js";
import {OnclickEvent} from "../stl/index.js";

export class SelectionProcess extends Process {
    editorCtx: EditorContext;
    constructor(processContext: ProcessConfig, config: { editorContext: EditorContext }) {
        super(processContext);
        this.editorCtx = config.editorContext;
    }
    update(ctx: InstanceContext) {
        let clickedSomething = false;
        for (const onclickEvent of ctx.events.get(OnclickEvent)) {
            clickedSomething = true;
            const gameObject = onclickEvent.gameObject();
            if (ctx.input.isKeyHeld("ShiftLeft")) {
                const index = this.editorCtx.selected.indexOf(gameObject);
                if (index === -1) this.editorCtx.selected.push(gameObject);
                else this.editorCtx.selected.splice(index, 1);
            } else {
                this.editorCtx.selected = [gameObject];
            }
        }
        if (!clickedSomething && ctx.input.isMouseDown("left")) this.editorCtx.selected = [];

        if (ctx.input.isKeyDown("KeyB")) {
            this.editorCtx.showScreenSize = !this.editorCtx.showScreenSize;
        }
    }
}