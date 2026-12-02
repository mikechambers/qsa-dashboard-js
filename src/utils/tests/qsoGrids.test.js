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
import { getQsoGridSquares } from "@/utils/qsoGrids";
import { getGridName } from "@/utils/gridOverlay";
import { gridToLocation } from "@/utils/geo";

const qso = (grid) => ({
    senderLocation: grid ? gridToLocation(grid) : undefined,
});

describe("getQsoGridSquares", () => {
    it("has one square per grid, with a count", () => {
        const { features } = getQsoGridSquares([
            qso("FN42"),
            qso("FN42ab"),
            qso("CM87"),
            qso(undefined),
        ]);

        expect(features.map((f) => f.properties)).toEqual([
            { grid: "FN42", count: 2 },
            { grid: "CM87", count: 1 },
        ]);
    });

    it("covers the right part of the map", () => {
        const [square] = getQsoGridSquares([qso("FN42")]).features;
        const ring = square.geometry.coordinates[0];

        expect(ring[0]).toEqual([-72, 42]);
        expect(ring[2]).toEqual([-70, 43]);
        //the middle is in the same square, by the grid overlay's reckoning
        expect(getGridName(-71, 42.5, 4)).toBe("FN42");
    });

    it("is empty without QSOs", () => {
        expect(getQsoGridSquares([]).features).toEqual([]);
    });
});
