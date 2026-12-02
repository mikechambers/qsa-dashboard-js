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
import { SignalColor } from "@/enums/SignalColor";
import { isCqDx, SpotType } from "@/enums/SpotType";
import { SPOT_TYPE_COLORS } from "@/screens/dashboard/map/config";
import {
    getRxSpotColor,
    getRxSpotIconId,
    getRxSpotSignal,
} from "@/screens/dashboard/map/rxSpotIcons";

describe("station pin colors", () => {
    it("colors an RX station by its signal strength", () => {
        const signal = getRxSpotSignal(SpotType.RX, 5);
        expect(signal).toBe(SignalColor.STRONG);
        expect(getRxSpotColor(SpotType.RX, signal)).toBe(
            SignalColor.getColorForSNR(5),
        );
        expect(getRxSpotIconId(SpotType.RX, signal)).not.toBe(
            getRxSpotIconId(
                SpotType.RX,
                getRxSpotSignal(SpotType.RX, -20),
            ),
        );
    });

    it("gives CQ DX its own pin", () => {
        expect(getRxSpotIconId(SpotType.CQ, undefined, true)).not.toBe(
            getRxSpotIconId(SpotType.CQ),
        );
        expect(isCqDx(SpotType.CQ, { cqModifier: "DX" })).toBe(true);
        expect(isCqDx(SpotType.CQ, { cqModifier: "POTA" })).toBe(false);
        expect(isCqDx(SpotType.RX, { cqModifier: "DX" })).toBe(false);
    });

    it("leaves CQ stations the color of their type", () => {
        const signal = getRxSpotSignal(SpotType.CQ, 5);
        expect(signal).toBeUndefined();
        expect(getRxSpotColor(SpotType.CQ, signal)).toBe(
            SPOT_TYPE_COLORS[SpotType.CQ],
        );
    });
});

describe("new grid CQ pins", () => {
    it("have their own icon, which wins over DX", () => {
        expect(getRxSpotIconId(SpotType.CQ, undefined, false, true)).toBe(
            "rx-spot-CQ-NEW",
        );
        expect(getRxSpotIconId(SpotType.CQ, undefined, true, true)).toBe(
            "rx-spot-CQ-NEW",
        );
        expect(getRxSpotIconId(SpotType.CQ, undefined, true)).toBe(
            "rx-spot-CQ-DX",
        );
    });
});
