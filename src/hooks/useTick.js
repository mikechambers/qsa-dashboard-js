/* MIT License
 *
 * Copyright (c) 2026 Mike Chambers
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

//one clock shared by whatever changes as time passes, so that they all change
//at the same moment. It ticks once a second, on the second, and only runs while
//something is using it. Things that change less often ask for a slower rate,
//and only rerender at that rate

import { useSyncExternalStore } from "react";
import { TICK_INTERVAL_MS } from "@/consts/config";

const listeners = new Set();
let timer;
let now;

//each tick is timed to land when the second changes, which also stops it
//drifting
const schedule = () => {
    timer = setTimeout(
        () => {
            now = Date.now();
            listeners.forEach((l) => l());
            schedule();
        },
        TICK_INTERVAL_MS - (Date.now() % TICK_INTERVAL_MS),
    );
};

export function subscribe(listener) {
    if (!listeners.size) {
        now = Date.now();
        schedule();
    }
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
        if (!listeners.size) clearTimeout(timer);
    };
}

const noSubscribe = () => () => {};

//the time of the last tick. While stopped, the current time to the second, as
//React needs the same answer when it asks twice in a row
export const getNow = () =>
    listeners.size ? now : Math.floor(Date.now() / 1000) * 1000;

//the time rounded down to a multiple of every, which only changes once per
//every ms
export const getTick = (every) => Math.floor(getNow() / every) * every;

//the current time in ms, rounded down to a multiple of every. The caller
//rerenders when it changes. With enabled false it doesn't tick, and returns 0
export function useTick(every = TICK_INTERVAL_MS, enabled = true) {
    return useSyncExternalStore(enabled ? subscribe : noSubscribe, () =>
        enabled ? getTick(every) : 0,
    );
}
