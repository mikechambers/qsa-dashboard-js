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
import { TableTab } from "@/enums/TableTab";
import {
    getSelectedTab,
    getTabCounts,
    getTabFilter,
    getTableRows,
    shortAge,
} from "@/utils/tableRows";
import { LocationSource } from "@/enums/LocationSource";

const at = (seconds) => new Date(seconds * 1000);

const spot = (sequence, call, seconds, band = "20M") => ({
    sequence,
    receiverCall: call,
    band,
    date: at(seconds),
});

const rxSpotStatus = (type, call, seconds) => ({
    type,
    spot: {
        senderCall: call,
        date: at(seconds),
        band: "20M",
        frequency: 1,
    },
});

const show = (tx, rx, cq) => ({
    [SpotType.TX]: tx,
    [SpotType.RX]: rx,
    [SpotType.CQ]: cq,
});

//one spot is kept per receiver and band
const spots = [spot(2, "A", 30), spot(1, "A", 10, "40M")];

const qso = (call, seconds) => ({
    id: `${call}|${seconds}`,
    senderCall: call,
    date: at(seconds),
});
const rxSpotStatuses = [
    rxSpotStatus(SpotType.RX, "B", 20),
    rxSpotStatus(SpotType.CQ, "C", 40),
];

describe("getTableRows", () => {
    const calls = (filter) =>
        getTableRows(spots, rxSpotStatuses, filter).map((r) => r.call);

    it("mixes everything, newest first", () => {
        expect(calls(show(true, true, true))).toEqual(["C", "A", "B", "A"]);
    });

    it("has only the types that are on", () => {
        expect(calls(show(true, false, false))).toEqual(["A", "A"]);
        expect(calls(show(false, true, false))).toEqual(["B"]);
        expect(calls(show(false, true, true))).toEqual(["C", "B"]);
        expect(calls(show(false, false, false))).toEqual([]);
    });

    it("gives every row its own key", () => {
        const rows = getTableRows(
            spots,
            rxSpotStatuses,
            show(true, true, true),
        );
        const keys = rows.map((r) => r.key);
        expect(new Set(keys).size).toBe(keys.length);
    });

    it("gives spots and stations the same details", () => {
        const dxcc = { countryCode: "fr" };
        const location = { grid: "JN18" };
        const [fromSpot, fromRxSpotStatus] = getTableRows(
            [
                {
                    sequence: 1,
                    receiverCall: "A",
                    date: at(2),
                    receiverDXCC: dxcc,
                    receiverLocation: location,
                    snr: -5,
                    mode: "FT8",
                },
            ],
            [
                {
                    type: SpotType.RX,
                    spot: {
                        senderCall: "B",
                        date: at(1),
                        senderDXCC: dxcc,
                        senderLocation: location,
                        locationSource: LocationSource.COUNTRY,
                        snr: -9,
                        mode: "FT8",
                    },
                },
            ],
            show(true, true, true),
        );

        const shared = { dxcc, countryCode: "fr", location, mode: "FT8" };
        expect(fromSpot).toMatchObject({
            ...shared,
            snr: -5,
            theyHearYou: { snr: -5, date: at(2) },
        });
        expect(fromRxSpotStatus).toMatchObject({
            ...shared,
            snr: -9,
            youHearThem: { snr: -9, date: at(1) },
        });
        expect(fromSpot.youHearThem).toBeUndefined();
        expect(fromRxSpotStatus.theyHearYou).toBeUndefined();
    });

    it("has no frequency without a band", () => {
        const [row] = getTableRows(
            [],
            [
                {
                    type: SpotType.CQ,
                    spot: { senderCall: "C", date: at(1), frequency: 1500 },
                },
            ],
            show(true, true, true),
        );
        expect(row.frequency).toBeUndefined();
    });
});

describe("QSO rows", () => {
    const all = { ...show(true, true, true), [SpotType.QSO]: true };

    it("are listed with the rest, newest first", () => {
        const rows = getTableRows(spots, [], all, [qso("Q", 20)]);
        expect(rows.map((r) => r.call)).toEqual(["A", "Q", "A"]);
        expect(rows[1].type).toBe(SpotType.QSO);
        expect(rows[1].key).toBe("qso-Q|20");
    });

    it("follow the type filter", () => {
        const rows = getTableRows(spots, [], show(true, true, true), [
            qso("Q", 20),
        ]);
        expect(rows.some((r) => r.type === SpotType.QSO)).toBe(false);
    });

    it("have both reports, when known", () => {
        const [row] = getTableRows([], [], all, [
            { ...qso("Q", 20), snr: -10, reportReceived: 2 },
        ]);
        expect(row.youHearThem.snr).toBe(-10);
        expect(row.theyHearYou.snr).toBe(2);

        const [none] = getTableRows([], [], all, [qso("Q", 20)]);
        expect(none.youHearThem).toBeUndefined();
        expect(none.theyHearYou).toBeUndefined();
    });
});

describe("tabs and the type filter", () => {
    it("counts every tab", () => {
        expect(getTabCounts(spots, rxSpotStatuses, [qso("Q", 5)])).toEqual({
            [TableTab.ALL]: 5,
            [TableTab.TX]: 2,
            [TableTab.RX]: 1,
            [TableTab.CQ]: 1,
            [TableTab.QSO]: 1,
        });
    });

    it("counts no QSOs when there are none", () => {
        expect(getTabCounts(spots, rxSpotStatuses)[TableTab.QSO]).toBe(0);
    });

    it.each(Object.values(TableTab))("picking %s selects it", (tab) => {
        expect(getSelectedTab(getTabFilter(tab))).toBe(tab);
    });

    it("selects no tab for a mix or nothing", () => {
        expect(getSelectedTab(show(true, false, true))).toBeUndefined();
        expect(getSelectedTab(show(false, false, false))).toBeUndefined();
    });
});

describe("shortAge", () => {
    it.each([
        [8, "8s"],
        [125, "2m"],
        [7300, "2h"],
        [90000, "1d"],
        [-2, "0s"],
    ])("%i seconds is %s", (seconds, text) => {
        expect(shortAge(at(0), seconds * 1000)).toBe(text);
    });
});
