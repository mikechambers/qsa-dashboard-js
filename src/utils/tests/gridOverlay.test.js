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

import { describe, it, expect } from "vitest";
import { getGridName, getGridOverlay } from "@/utils/gridOverlay";

describe("getGridName", () => {
    it("names fields, squares and subsquares", () => {
        //San Francisco
        expect(getGridName(-122.42, 37.77, 2)).toBe("CM");
        expect(getGridName(-122.42, 37.77, 4)).toBe("CM87");
        expect(getGridName(-122.42, 37.77, 6)).toBe("CM87ss");
    });

    it("names the corners of the grid", () => {
        expect(getGridName(-179.99, -89.99, 6)).toBe("AA00aa");
        expect(getGridName(179.99, 89.99, 6)).toBe("RR99xx");
    });

    it("wraps longitudes past the antimeridian", () => {
        expect(getGridName(139.7 - 360, 35.7, 4)).toBe(
            getGridName(139.7, 35.7, 4),
        );
        expect(getGridName(-170 + 360, 10, 4)).toBe(getGridName(-170, 10, 4));
    });
});

describe("getGridOverlay", () => {
    const names = (overlay) =>
        overlay.labels.features.map((f) => f.properties.name).sort();

    it("covers the bounds with whole cells", () => {
        const overlay = getGridOverlay(
            { west: -123, south: 37.5, east: -121.5, north: 38.5 },
            4,
        );

        expect(names(overlay)).toEqual(["CM87", "CM88", "CM97", "CM98"]);
        //3 meridians (-124, -122, -120) and 3 parallels (37, 38, 39)
        expect(overlay.lines.features).toHaveLength(6);
    });

    it("keeps unwrapped longitudes across the antimeridian", () => {
        const overlay = getGridOverlay(
            { west: 178, south: 0, east: 182, north: 1 },
            4,
        );

        expect(names(overlay)).toEqual(["AJ00", "RJ90"]);
        const lons = overlay.lines.features
            .map((f) => f.geometry.coordinates[0][0])
            .filter((lon, i, all) => all.indexOf(lon) === i);
        expect(Math.max(...lons)).toBe(182);
    });

    it("draws the world once when zoomed far out", () => {
        const overlay = getGridOverlay(
            { west: -500, south: -85, east: 500, north: 85 },
            2,
        );

        expect(overlay.labels.features).toHaveLength(18 * 18);
    });

    it("leaves labels out past maxLabels, but keeps the lines", () => {
        const overlay = getGridOverlay(
            { west: -180, south: -90, east: 180, north: 90 },
            4,
            1000,
        );

        expect(overlay.labels.features).toHaveLength(0);
        expect(overlay.lines.features.length).toBeGreaterThan(0);
    });
});
