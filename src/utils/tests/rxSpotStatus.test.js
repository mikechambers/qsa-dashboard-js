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
import {
    getRxSpotStatuses,
    getShownRxSpotStatuses,
    getWorkingCall,
    isMappable,
    mergeRx,
    mergeLateRx,
} from "@/utils/rxSpotStatus";
import { CQ_EXPIRY_MS } from "@/consts/config";
import { DecodeType } from "@/enums/DecodeType";
import { SpotType } from "@/enums/SpotType";
import { LocationSource } from "@/enums/LocationSource";

const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);

const rxSpot = (values) => ({
    senderCall: "K1ABC",
    decodeType: DecodeType.CQ,
    band: "20M",
    date: new Date(NOW),
    ...values,
});

const calls = (rxSpots, options) =>
    getRxSpotStatuses(rxSpots, { now: NOW, ...options }).map((s) => s.spot);

describe("getRxSpotStatuses", () => {
    it("returns each station once, using its newest spot", () => {
        const rxSpots = [rxSpot({ snr: -5 }), rxSpot({ snr: -12 })];

        expect(calls(rxSpots)).toEqual([rxSpots[0]]);
    });

    it("tells CQs from other stations", () => {
        const rxSpots = [
            rxSpot(),
            rxSpot({
                senderCall: "DL2XYZ",
                decodeType: DecodeType.REPORT,
                toCall: "N1XYZ",
            }),
        ];
        const types = getRxSpotStatuses(rxSpots, { now: NOW }).map(
            (s) => s.type,
        );

        expect(types).toEqual([SpotType.CQ, SpotType.RX]);
    });

    it("marks stations calling us, until they sign off", () => {
        const to = (senderCall, decodeType) =>
            rxSpot({ senderCall, decodeType, toCall: "W6MSH" });
        const rxSpots = [
            to("DL2XYZ", DecodeType.GRID),
            to("G4ABC", DecodeType.SEVENTY_THREE),
            to("F5ABC", DecodeType.RR73),
        ];
        const flags = getRxSpotStatuses(rxSpots, {
            now: NOW,
            myCall: "W6MSH",
        }).map((s) => s.callingYou);

        expect(flags).toEqual([true, false, false]);
    });

    it("marks the station being worked, and keeps it if it fades", () => {
        const old = rxSpot({
            toCall: "W6MSH",
            decodeType: DecodeType.REPORT,
            date: new Date(NOW - CQ_EXPIRY_MS - 1),
        });
        const [rxSpotStatus] = getRxSpotStatuses([old], {
            now: NOW,
            myCall: "W6MSH",
            workingCall: "K1ABC",
        });

        expect(rxSpotStatus).toMatchObject({
            working: true,
            callingYou: false,
        });
    });

    it("uses only the latest thing a station said", () => {
        const rxSpots = [
            rxSpot({ decodeType: DecodeType.REPORT, toCall: "N1XYZ" }),
            rxSpot(),
        ];

        expect(calls(rxSpots)).toEqual([rxSpots[0]]);
    });

    it("leaves out our own call", () => {
        expect(calls([rxSpot()], { myCall: "K1ABC" })).toEqual([]);
    });

    it("shows an old CQ as RX, and keeps it", () => {
        const rxSpots = [
            rxSpot({ date: new Date(NOW - CQ_EXPIRY_MS - 1) }),
            rxSpot({
                senderCall: "DL2XYZ",
                date: new Date(NOW - CQ_EXPIRY_MS),
            }),
        ];
        const types = getRxSpotStatuses(rxSpots, { now: NOW }).map(
            (s) => s.type,
        );

        expect(types).toEqual([SpotType.RX, SpotType.CQ]);
    });

    it("stops showing an old call to us as calling you", () => {
        const old = rxSpot({
            decodeType: DecodeType.GRID,
            toCall: "W6MSH",
            date: new Date(NOW - CQ_EXPIRY_MS - 1),
        });
        const [rxSpotStatus] = getRxSpotStatuses([old], {
            now: NOW,
            myCall: "W6MSH",
        });

        expect(rxSpotStatus.callingYou).toBe(false);
    });

    it("keeps a played back spot with an old time stamp", () => {
        const rxSpots = [rxSpot({ date: new Date(NOW - 5 * 60 * 60 * 1000) })];

        expect(calls(rxSpots)).toEqual(rxSpots);
    });

    it("keeps each band, with CQs only on the current one", () => {
        const rxSpots = [rxSpot({ band: "40M" }), rxSpot()];
        const rxSpotStatuses = getRxSpotStatuses(rxSpots, {
            now: NOW,
            band: "20M",
            workingCall: "K1ABC",
        });

        expect(rxSpotStatuses.map((s) => [s.type, s.working])).toEqual([
            [SpotType.RX, false],
            [SpotType.CQ, true],
        ]);
    });

    it("has nothing live once WSJT-X has gone", () => {
        const [rxSpotStatus] = getRxSpotStatuses([rxSpot()], {
            now: NOW,
            workingCall: "K1ABC",
            live: false,
        });

        expect(rxSpotStatus).toMatchObject({
            type: SpotType.RX,
            working: false,
        });
    });
});

describe("mergeRx", () => {
    it("keeps the latest of each station on each band, up to a limit", () => {
        const older = [rxSpot({ snr: 1 }), rxSpot({ band: "40M" })];
        const newer = [rxSpot({ snr: 2 }), rxSpot({ senderCall: undefined })];

        expect(mergeRx(newer, older, 10)).toEqual([newer[0], older[1]]);
        expect(mergeRx(newer, older, 1)).toEqual([newer[0]]);
    });
});

describe("isMappable", () => {
    it("leaves out stations only placed by country", () => {
        const location = {};

        expect(
            isMappable({
                senderLocation: location,
                locationSource: LocationSource.MESSAGE,
            }),
        ).toBe(true);
        expect(
            isMappable({
                senderLocation: location,
                locationSource: LocationSource.HISTORY,
            }),
        ).toBe(true);
        expect(
            isMappable({
                senderLocation: location,
                locationSource: LocationSource.COUNTRY,
            }),
        ).toBe(false);
        expect(isMappable({})).toBe(false);
    });
});

describe("getWorkingCall", () => {
    const status = { txEnabled: true, dxCall: "K1ABC", txMessage: "" };

    it("is the DX call while Tx is on", () => {
        expect(getWorkingCall(status)).toBe("K1ABC");
        expect(
            getWorkingCall({
                ...status,
                txEnabled: false,
                transmitting: true,
            }),
        ).toBe("K1ABC");
    });

    it("is nothing while Tx is off", () => {
        expect(getWorkingCall({ ...status, txEnabled: false })).toBe(undefined);
        expect(getWorkingCall(null)).toBe(undefined);
    });

    it("is nothing while calling CQ", () => {
        expect(getWorkingCall({ ...status, txMessage: "CQ W6MSH CM87" })).toBe(
            undefined,
        );
    });
});

describe("getShownRxSpotStatuses", () => {
    const rxSpotStatus = (values) => ({
        type: SpotType.RX,
        ...values,
    });

    it("hides filtered types, including stations with a line", () => {
        const rxSpotStatuses = [
            rxSpotStatus(),
            rxSpotStatus({ type: SpotType.CQ }),
            rxSpotStatus({ callingYou: true }),
            rxSpotStatus({ working: true }),
        ];
        const show = { [SpotType.RX]: false, [SpotType.CQ]: true };

        expect(getShownRxSpotStatuses(rxSpotStatuses, show)).toEqual([
            rxSpotStatuses[1],
        ]);
    });
});

describe("mergeLateRx", () => {
    const report = (senderCall, seconds) => ({
        senderCall,
        band: "20M",
        date: new Date(NOW + seconds * 1000),
    });

    it("keeps the latest of each station, whatever order they arrive in", () => {
        const prev = [report("K1ABC", 20)];
        const batch = [report("K1ABC", 10), report("N2DEF", 30)];

        expect(mergeLateRx(batch, prev, 10)).toEqual([batch[1], prev[0]]);
    });
});
