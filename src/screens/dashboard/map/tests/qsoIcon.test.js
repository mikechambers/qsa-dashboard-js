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
import { QsoMark, getQsoMark } from "@/enums/QsoMark";
import { QSO_NO_REPORT_COLOR } from "@/screens/dashboard/map/config";
import {
    getQsoColor,
    getQsoIconId,
    getQsoSignal,
} from "@/screens/dashboard/map/qsoIcon";

describe("QSO marker colors", () => {
    it("are on the signal scale, from the report we sent", () => {
        const signal = getQsoSignal(-20);
        expect(signal).toBe(SignalColor.VERY_WEAK);
        expect(getQsoColor(signal)).toBe(SignalColor.getColorForSNR(-20));
        expect(getQsoIconId(signal)).toBe("qso-marker-VERY_WEAK");
    });

    it("are gray without a report", () => {
        expect(getQsoSignal(undefined)).toBeUndefined();
        expect(getQsoColor(undefined)).toBe(QSO_NO_REPORT_COLOR);
        expect(getQsoIconId(undefined)).toBe("qso-marker");
    });
});

describe("QSO markers from this session", () => {
    it("have their own icon for each mark", () => {
        expect(getQsoIconId(SignalColor.STRONG, QsoMark.SESSION)).toBe(
            "qso-marker-STRONG-SESSION",
        );
        expect(getQsoIconId(undefined, QsoMark.SESSION)).toBe(
            "qso-marker-SESSION",
        );
        expect(getQsoIconId(SignalColor.STRONG, QsoMark.NEW_REGION)).toBe(
            "qso-marker-STRONG-NEW_REGION",
        );
        expect(getQsoIconId(SignalColor.STRONG, undefined)).toBe(
            "qso-marker-STRONG",
        );
    });

    it("get a + in a new region, or else a dot", () => {
        expect(getQsoMark({})).toBeUndefined();
        expect(getQsoMark({ session: true })).toBe(QsoMark.SESSION);
        expect(getQsoMark({ session: true, newRegion: true })).toBe(
            QsoMark.NEW_REGION,
        );
    });
});
