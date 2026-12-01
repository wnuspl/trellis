export interface FrameClock {
    start(onFrame: (dt: number) => void): void;
    stop(): void;
}

export class RafClock implements FrameClock {
    #id = 0;
    start(onFrame: (dt: number) => void) {
        let last = performance.now();
        const loop = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.1) * 60; // seconds, capped after tab switches
            last = now;
            onFrame(dt);
            this.#id = requestAnimationFrame(loop);
        };
        this.#id = requestAnimationFrame(loop);
    }
    stop() { cancelAnimationFrame(this.#id); }
}

export class DummyClock implements FrameClock {
    start(onFrame: (dt: number) => void) {}
    stop() {}
}