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

import { describe, expect, it } from "vitest";
import { SpotType } from "@/enums/SpotType";
import {
    getCqAlertCalls,
    getHeardTimes,
    isFresh,
    isInBounds,
} from "@/utils/cqAlert";

const MINUTE = 60_000;
const NOW = 1_000_000_000;

const status = ({
    call = "K1ABC",
    band = "20m",
    grid = "FN42",
    date = NOW,
    type = SpotType.CQ,
} = {}) => ({
    type,
    spot: {
        senderCall: call,
        band,
        senderLocation: { grid },
        date: new Date(date),
    },
});

//the log has worked CM87 only, so FN42 is new
const WORKED = new Set(["CM87"]);

const alert = (statuses, options = {}) =>
    getCqAlertCalls(statuses, {
        heardTimes: new Map(),
        workedGrids: WORKED,
        lastAlerts: new Map(),
        isVisible: () => true,
        now: NOW,
        cooldownMs: 10 * MINUTE,
        ...options,
    });

describe("isFresh", () => {
    it("is fresh when not seen, or heard again", () => {
        const before = getHeardTimes([status()]);

        expect(isFresh(status(), before)).toBe(false);
        expect(isFresh(status({ date: NOW + 15_000 }), before)).toBe(true);
        expect(isFresh(status({ band: "40m" }), before)).toBe(true);
    });
});

describe("isInBounds", () => {
    const bounds = { west: -130, south: 20, east: -60, north: 55 };

    it("checks the point is inside", () => {
        expect(isInBounds([-100, 40], bounds)).toBe(true);
        expect(isInBounds([0, 40], bounds)).toBe(false);
        expect(isInBounds([-100, 60], bounds)).toBe(false);
    });

    it("handles a view across the date line", () => {
        const pacific = { west: 150, south: -10, east: 210, north: 30 };
        expect(isInBounds([-170, 20], pacific)).toBe(true);
        expect(isInBounds([160, 20], pacific)).toBe(true);
        expect(isInBounds([100, 20], pacific)).toBe(false);
    });
});

describe("getCqAlertCalls", () => {
    it("alerts for a fresh CQ from a new grid", () => {
        expect(alert([status()])).toEqual(["K1ABC"]);
    });

    it("ignores a CQ already heard", () => {
        const heardTimes = getHeardTimes([status()]);
        expect(alert([status()], { heardTimes })).toEqual([]);
    });

    it("ignores worked grids, RX spots and an empty log", () => {
        expect(alert([status({ grid: "CM87" })])).toEqual([]);
        expect(alert([status({ type: SpotType.RX })])).toEqual([]);
        expect(alert([status()], { workedGrids: new Set() })).toEqual([]);
    });

    it("ignores one out of view", () => {
        expect(alert([status()], { isVisible: () => false })).toEqual([]);
    });

    it("waits out the cooldown for each callsign, whatever the grid", () => {
        const lastAlerts = new Map([["K1ABC", NOW - 5 * MINUTE]]);

        expect(alert([status({ grid: "FN31" })], { lastAlerts })).toEqual([]);
        expect(
            alert([status()], { lastAlerts, now: NOW + 5 * MINUTE }),
        ).toEqual(["K1ABC"]);
    });

    it("lists a callsign once when heard on two bands", () => {
        expect(alert([status(), status({ band: "40m" })])).toEqual(["K1ABC"]);
    });
});
