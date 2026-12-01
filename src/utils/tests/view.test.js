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
import { UnitType } from "@/enums/UnitType";
import {
    convertAndFormatCompactDistance,
    convertAndFormatDistance,
    fromDistanceUnit,
    getDistanceUnit,
    toDistanceUnit,
} from "@/utils/view";

describe("distance units", () => {
    it("converts to and from the units being shown", () => {
        expect(toDistanceUnit(100, UnitType.METRIC)).toBe(100);
        expect(toDistanceUnit(100, UnitType.IMPERIAL)).toBeCloseTo(62.14, 2);
        expect(fromDistanceUnit(100, UnitType.METRIC)).toBe(100);
        expect(fromDistanceUnit(62.1371, UnitType.IMPERIAL)).toBeCloseTo(
            100,
            1,
        );
    });

    it("names the unit, km if not set", () => {
        expect(getDistanceUnit(UnitType.METRIC)).toBe("km");
        expect(getDistanceUnit(UnitType.IMPERIAL)).toBe("mi");
        expect(getDistanceUnit(undefined)).toBe("km");
    });

    it("formats a distance", () => {
        expect(convertAndFormatDistance(1000, UnitType.IMPERIAL)).toEqual({
            d: (621).toLocaleString(),
            unit: "mi",
        });
    });

    it("shortens large distances for tight spaces", () => {
        expect(
            convertAndFormatCompactDistance(12_649, UnitType.METRIC),
        ).toEqual({ d: "12.6k", unit: "km" });
        expect(convertAndFormatCompactDistance(321.4, UnitType.METRIC)).toEqual(
            {
                d: "321",
                unit: "km",
            },
        );
    });
});
