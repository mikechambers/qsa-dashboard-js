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
import { topologyToGeoJSON, topologyToLines } from "@/utils/topology";
import cqZones from "@/data/cqZones.json";
import ituZones from "@/data/ituZones.json";

//two squares side by side, sharing their middle edge (arc 1)
const TOPOLOGY = {
    type: "Topology",
    transform: { scale: [0.5, 0.5], translate: [10, 20] },
    objects: {
        zones: {
            type: "GeometryCollection",
            geometries: [
                { type: "Polygon", arcs: [[0, 1]], properties: { zone: 1 } },
                { type: "Polygon", arcs: [[2, ~1]], properties: { zone: 2 } },
            ],
        },
    },
    arcs: [
        //(2,2) -> (0,2) -> (0,0) -> (2,0): the left square's outside
        [
            [2, 2],
            [-2, 0],
            [0, -2],
            [2, 0],
        ],
        //(2,0) -> (2,2): the shared edge
        [
            [2, 0],
            [0, 2],
        ],
        //(2,0) -> (4,0) -> (4,2) -> (2,2): the right square's outside
        [
            [2, 0],
            [2, 0],
            [0, 2],
            [-2, 0],
        ],
    ],
};

describe("topologyToGeoJSON", () => {
    it("decodes the steps, scale and translate", () => {
        const [left] = topologyToGeoJSON(TOPOLOGY, "zones").features;
        expect(left.properties).toEqual({ zone: 1 });
        expect(left.geometry.coordinates).toEqual([
            [
                [11, 21],
                [10, 21],
                [10, 20],
                [11, 20],
                [11, 21],
            ],
        ]);
    });

    it("joins arcs without repeating the shared point, and reverses ~index", () => {
        const [, right] = topologyToGeoJSON(TOPOLOGY, "zones").features;
        //arc 2: (2,0) (4,0) (4,2) (2,2), then arc 1 reversed: (2,2) (2,0)
        expect(right.geometry.coordinates).toEqual([
            [
                [11, 20],
                [12, 20],
                [12, 21],
                [11, 21],
                [11, 20],
            ],
        ]);
    });
});

describe("topologyToLines", () => {
    it("has each arc once, shared edges included", () => {
        const [feature] = topologyToLines(TOPOLOGY).features;
        expect(feature.geometry.type).toBe("MultiLineString");
        expect(feature.geometry.coordinates).toEqual([
            [
                [11, 21],
                [10, 21],
                [10, 20],
                [11, 20],
            ],
            [
                [11, 20],
                [11, 21],
            ],
            [
                [11, 20],
                [12, 20],
                [12, 21],
                [11, 21],
            ],
        ]);
    });
});

//the generated zone files: every zone there once, as a closed ring
describe.each([
    ["CQ", cqZones, 40],
    ["ITU", ituZones, 90],
])("%s zone file", (_, topology, count) => {
    const { features } = topologyToGeoJSON(topology, "zones");

    it(`has zones 1 to ${count}`, () => {
        const zones = features
            .map((f) => f.properties.zone)
            .sort((a, b) => a - b);
        expect(zones).toEqual(Array.from({ length: count }, (_, i) => i + 1));
    });

    it("has closed rings", () => {
        for (const feature of features) {
            for (const ring of feature.geometry.coordinates) {
                expect(ring.length).toBeGreaterThanOrEqual(4);
                expect(ring.at(-1)).toEqual(ring[0]);
            }
        }
    });

    it("has a label point in each zone's box", () => {
        for (const feature of features) {
            const [lon, lat] = feature.properties.label;
            const points = feature.geometry.coordinates.flat();
            const lons = points.map((p) => p[0]);
            const lats = points.map((p) => p[1]);
            expect(lat).toBeGreaterThanOrEqual(Math.min(...lats));
            expect(lat).toBeLessThanOrEqual(Math.max(...lats));
            //a zone past the 180 line can have its label on the other side
            const inBox = (x) =>
                x >= Math.min(...lons) && x <= Math.max(...lons);
            expect(inBox(lon) || inBox(lon + 360) || inBox(lon - 360)).toBe(
                true,
            );
        }
    });
});
