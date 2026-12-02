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
import { findZone, getQsoZones } from "@/utils/qsoZones";
import { topologyToGeoJSON } from "@/utils/topology";
import { gridToLocation } from "@/utils/geo";
import { GridType } from "@/enums/GridType";
import cqTopology from "@/data/cqZones.json";
import ituTopology from "@/data/ituZones.json";

const cqZones = topologyToGeoJSON(cqTopology, "zones");
const ituZones = topologyToGeoJSON(ituTopology, "zones");

const qso = (grid, zones = {}) => ({
    senderLocation: grid ? gridToLocation(grid) : undefined,
    ...zones,
});

describe("findZone", () => {
    it("finds the zone a point is in", () => {
        //San Francisco, Tokyo, Sydney, London
        expect(findZone(cqZones, [-122.4, 37.8])).toBe(3);
        expect(findZone(cqZones, [139.7, 35.7])).toBe(25);
        expect(findZone(cqZones, [151.2, -33.9])).toBe(30);
        expect(findZone(cqZones, [-0.1, 51.5])).toBe(14);
        expect(findZone(ituZones, [-122.4, 37.8])).toBe(6);
        expect(findZone(ituZones, [-0.1, 51.5])).toBe(27);
    });

    it("finds zones that cross the 180 line", () => {
        //Anchorage, Alaska is in CQ zone 1, which runs past -180
        expect(findZone(cqZones, [-149.9, 61.2])).toBe(1);
        //Fiji (east of 180, at -178) and Chukotka (at 177)
        expect(findZone(cqZones, [-178.4, -18.1])).toBe(32);
        expect(findZone(cqZones, [177.5, 64.7])).toBe(19);
    });
});

describe("getQsoZones", () => {
    it("uses the zone from the log first", () => {
        //a station logged in CQ 4, though its grid is in CQ 3
        const { features } = getQsoZones(
            [qso("CM87", { cqZone: 4 })],
            GridType.CQ_ZONES,
            cqZones,
        );
        expect(features.map((f) => f.properties)).toEqual([
            { zone: 4, count: 1 },
        ]);
    });

    it("finds the zone from the grid when the log has none", () => {
        const { features } = getQsoZones(
            [qso("CM87"), qso("CM87ab"), qso("JO01")],
            GridType.CQ_ZONES,
            cqZones,
        );
        expect(features.map((f) => f.properties)).toEqual([
            { zone: 3, count: 2 },
            { zone: 14, count: 1 },
        ]);
    });

    it("reads the ITU field for ITU zones", () => {
        const { features } = getQsoZones(
            [qso("CM87", { cqZone: 4, ituZone: 7 })],
            GridType.ITU_ZONES,
            ituZones,
        );
        expect(features.map((f) => f.properties.zone)).toEqual([7]);
    });

    it("leaves out QSOs with no zone and no grid", () => {
        expect(
            getQsoZones([qso(undefined)], GridType.CQ_ZONES, cqZones).features,
        ).toEqual([]);
    });

    it("returns the zones' shapes", () => {
        const [zone] = getQsoZones(
            [qso("CM87")],
            GridType.CQ_ZONES,
            cqZones,
        ).features;
        expect(zone.geometry.type).toBe("Polygon");
        expect(zone.geometry.coordinates[0].length).toBeGreaterThan(3);
    });
});
