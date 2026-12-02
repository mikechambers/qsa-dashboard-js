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
import { getNewRegions } from "@/utils/newRegions";
import { topologyToGeoJSON } from "@/utils/topology";
import { gridToLocation } from "@/utils/geo";
import { GridType } from "@/enums/GridType";
import cqTopology from "@/data/cqZones.json";

const cqZones = topologyToGeoJSON(cqTopology, "zones");

let nextId = 1;
const qso = (grid, extra = {}) => ({
    id: nextId++,
    senderLocation: grid ? gridToLocation(grid) : undefined,
    ...extra,
});
const sessionQso = (grid, extra = {}) => qso(grid, { session: true, ...extra });

const isSession = (q) => q.session;
const count = (qsos, type, zones) =>
    getNewRegions(qsos, type, zones, isSession).count;

describe("getNewRegions", () => {
    it("counts squares worked only this session", () => {
        const qsos = [
            sessionQso("CM87"),
            sessionQso("JO01"),
            qso("JO01ab"),
            qso("FN31"),
        ];
        expect(count(qsos, GridType.MAIDENHEAD)).toBe(1);
    });

    it("counts a square once, however many QSOs are in it", () => {
        const qsos = [sessionQso("CM87"), sessionQso("CM87ab")];
        expect(count(qsos, GridType.MAIDENHEAD)).toBe(1);
    });

    it("is 0 with no session QSOs", () => {
        expect(count([qso("CM87")], GridType.MAIDENHEAD)).toBe(0);
        expect(count([], GridType.MAIDENHEAD)).toBe(0);
    });

    it("leaves out QSOs without a grid", () => {
        expect(count([sessionQso()], GridType.MAIDENHEAD)).toBe(0);
    });

    it("counts zones, using the log's zone first", () => {
        //CM87 is in CQ 3, JO01 in CQ 14
        const qsos = [
            sessionQso("CM87"),
            sessionQso("JO01"),
            qso("JO01"),
            //logged in CQ 4, so CQ 4 isn't new, and CQ 3 still is
            sessionQso("CM87", { cqZone: 4 }),
            qso(undefined, { cqZone: 4 }),
        ];
        expect(count(qsos, GridType.CQ_ZONES, cqZones)).toBe(1);
    });

    it("is 0 for zones that haven't loaded", () => {
        expect(count([sessionQso("CM87")], GridType.CQ_ZONES)).toBe(0);
    });

    it("gives the ids of the session QSOs in new regions", () => {
        const a = sessionQso("CM87");
        const b = sessionQso("CM87ab");
        const c = sessionQso("JO01");
        const old = qso("JO01");
        const { qsoIds } = getNewRegions(
            [a, b, c, old],
            GridType.MAIDENHEAD,
            undefined,
            isSession,
        );
        expect([...qsoIds].sort()).toEqual([a.id, b.id].sort());
    });
});
