import {DummyAssetManager, DummyClock, DummyDisplay, Instance, type InstanceSystems} from "../instance/index.js";
import {DefaultInstanceConfig} from "../instance/instance-config.js";

export function createHeadlessInstance() {
    const systems: InstanceSystems = {
        assetManager: new DummyAssetManager(),
        display: new DummyDisplay(),
        frameClock: new DummyClock()
    }
    return new Instance(DefaultInstanceConfig, systems);
}