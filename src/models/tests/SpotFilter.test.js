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
import { SpotFilter, SpotFilterDefaults } from "@/models/SpotFilter";
import { ALL_CASES } from "@/consts";
import { MIN_SNR } from "@/consts/config";

//the filter only reads these fields, so plain objects are enough
const spot = (overrides = {}) => ({
    receiverCall: "K1ABC",
    band: "20M",
    mode: "FT8",
    snr: -10,
    distance: 1000,
    ...overrides,
});

describe("SpotFilter defaults", () => {
    it("has no active filter", () => {
        expect(new SpotFilter().hasFilter()).toBe(false);
    });

    it("lets a normal spot through", () => {
        expect(new SpotFilter().filterTx([spot()])).toHaveLength(1);
    });

    it("hides spots weaker than the minimum SNR, even with no filter set", () => {
        const spots = [spot({ snr: MIN_SNR }), spot({ snr: MIN_SNR - 1 })];
        expect(new SpotFilter().filterTx(spots)).toHaveLength(1);
    });
});

describe("SpotFilter.with", () => {
    it("returns a new filter and leaves the original alone", () => {
        const a = new SpotFilter();
        const b = a.with({ band: "40M" });

        expect(b).not.toBe(a);
        expect(b).toBeInstanceOf(SpotFilter);
        expect(a.band).toBe(ALL_CASES);
        expect(b.band).toBe("40M");
    });
});

describe("SpotFilter.hasFilter", () => {
    it.each([
        ["callsign", { callsign: "K1" }],
        ["band", { band: "20M" }],
        ["mode", { mode: "FT8" }],
        ["snr", { snr: -5 }],
        ["distance", { distance: 100 }],
        ["skipDuplicates", { skipDuplicates: true }],
    ])("is true when %s is changed", (_name, change) => {
        expect(new SpotFilter().with(change).hasFilter()).toBe(true);
    });

    it("is false again once values go back to the defaults", () => {
        const f = new SpotFilter()
            .with({ band: "20M" })
            .with({ band: SpotFilterDefaults.BAND });
        expect(f.hasFilter()).toBe(false);
    });
});

describe("SpotFilter.filterTx", () => {
    it("matches the receiver callsign by prefix, ignoring case", () => {
        const spots = [
            spot({ receiverCall: "K1ABC" }),
            spot({ receiverCall: "K2XYZ" }),
            spot({ receiverCall: "W1AW" }),
        ];
        const result = new SpotFilter()
            .with({ callsign: "k1" })
            .filterTx(spots);
        expect(result.map((s) => s.receiverCall)).toEqual(["K1ABC"]);
    });

    it("ignores spaces around the callsign", () => {
        const spots = [spot({ receiverCall: "K1ABC" })];
        const filter = new SpotFilter().with({ callsign: " k1 " });
        expect(filter.filterTx(spots)).toHaveLength(1);
        expect(new SpotFilter().with({ callsign: " " }).hasFilter()).toBe(
            false,
        );
    });

    it("does not match a callsign in the middle", () => {
        const result = new SpotFilter()
            .with({ callsign: "ABC" })
            .filterTx([spot({ receiverCall: "K1ABC" })]);
        expect(result).toHaveLength(0);
    });

    it("handles a spot with no receiver callsign", () => {
        const result = new SpotFilter()
            .with({ callsign: "K1" })
            .filterTx([spot({ receiverCall: undefined })]);
        expect(result).toHaveLength(0);
    });

    it("filters by band", () => {
        const spots = [spot({ band: "20M" }), spot({ band: "40M" })];
        const result = new SpotFilter().with({ band: "40M" }).filterTx(spots);
        expect(result.map((s) => s.band)).toEqual(["40M"]);
    });

    it("filters by mode", () => {
        const spots = [spot({ mode: "FT8" }), spot({ mode: "CW" })];
        const result = new SpotFilter().with({ mode: "CW" }).filterTx(spots);
        expect(result.map((s) => s.mode)).toEqual(["CW"]);
    });

    it("keeps spots at exactly the minimum SNR and drops weaker ones", () => {
        const spots = [spot({ snr: -5 }), spot({ snr: -6 }), spot({ snr: 3 })];
        const result = new SpotFilter().with({ snr: -5 }).filterTx(spots);
        expect(result.map((s) => s.snr)).toEqual([-5, 3]);
    });

    it("keeps spots at exactly the minimum distance and drops closer ones", () => {
        const spots = [
            spot({ distance: 99 }),
            spot({ distance: 100 }),
            spot({ distance: 5000 }),
        ];
        const result = new SpotFilter().with({ distance: 100 }).filterTx(spots);
        expect(result.map((s) => s.distance)).toEqual([100, 5000]);
    });

    it("combines filters", () => {
        const spots = [
            spot({ band: "20M", snr: -2 }),
            spot({ band: "20M", snr: -20 }),
            spot({ band: "40M", snr: -2 }),
        ];
        const result = new SpotFilter()
            .with({ band: "20M", snr: -10 })
            .filterTx(spots);
        expect(result).toHaveLength(1);
    });

    it("keeps only the first spot per receiver, band and mode when skipping duplicates", () => {
        //spots are newest first, so the newest one wins
        const spots = [
            spot({ receiverCall: "K1ABC", snr: -1 }),
            spot({ receiverCall: "K1ABC", snr: -9 }),
            spot({ receiverCall: "K1ABC", band: "40M", snr: -3 }),
            spot({ receiverCall: "K1ABC", mode: "FT4", snr: -4 }),
            spot({ receiverCall: "K2XYZ", snr: -5 }),
        ];
        const result = new SpotFilter()
            .with({ skipDuplicates: true })
            .filterTx(spots);
        expect(result.map((s) => s.snr)).toEqual([-1, -3, -4, -5]);
    });

    it("does not carry duplicate tracking between calls", () => {
        const f = new SpotFilter().with({ skipDuplicates: true });
        expect(f.filterTx([spot()])).toHaveLength(1);
        expect(f.filterTx([spot()])).toHaveLength(1);
    });

    it("returns a new array and does not change the input", () => {
        const spots = [spot(), spot({ snr: -50 })];
        const result = new SpotFilter().filterTx(spots);
        expect(spots).toHaveLength(2);
        expect(result).not.toBe(spots);
    });
});

describe("SpotFilter age and stations", () => {
    const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);
    const minutesAgo = (m) => new Date(NOW - m * 60_000);
    const rxSpotStatus = (values) => ({
        spot: {
            senderCall: "K1ABC",
            band: "20M",
            mode: "FT8",
            snr: -10,
            date: minutesAgo(1),
            ...values,
        },
    });

    it("filters spots and stations by age", () => {
        const filter = new SpotFilter().with({ age: 5 });
        const spots = [{ date: minutesAgo(4) }, { date: minutesAgo(6) }];
        const rxSpotStatuses = [
            rxSpotStatus(),
            rxSpotStatus({ date: minutesAgo(6) }),
        ];

        expect(filter.filterTx(spots, NOW)).toEqual([spots[0]]);
        expect(filter.filterRx(rxSpotStatuses, NOW)).toEqual([
            rxSpotStatuses[0],
        ]);
        expect(filter.hasFilter()).toBe(true);
    });

    it("applies the other filters to stations", () => {
        const rxSpotStatuses = [
            rxSpotStatus(),
            rxSpotStatus({ senderCall: "DL2XYZ" }),
            rxSpotStatus({ band: "40M" }),
            rxSpotStatus({ snr: -20 }),
        ];
        const filter = new SpotFilter().with({
            callsign: "k1",
            band: "20M",
            snr: -15,
        });

        expect(filter.filterRx(rxSpotStatuses, NOW)).toEqual([
            rxSpotStatuses[0],
        ]);
    });
});

describe("SpotFilter.filterQsos", () => {
    const NOW = Date.UTC(2026, 0, 1, 12, 0, 0);

    //the other station of a QSO is the sender
    const qso = (overrides = {}) => ({
        senderCall: "K1ABC",
        band: "20M",
        mode: "FT8",
        snr: -10,
        distance: 1000,
        date: new Date(NOW - 60_000),
        ...overrides,
    });

    it("matches the callsign against the other station", () => {
        const filter = new SpotFilter().with({ callsign: "k1" });
        const qsos = [qso(), qso({ senderCall: "DL2XYZ" })];

        expect(filter.filterQsos(qsos, NOW)).toEqual([qsos[0]]);
    });

    it("applies the same filters as spots", () => {
        const qsos = [qso(), qso({ band: "40M" }), qso({ distance: 10 })];
        const filter = new SpotFilter().with({ band: "20M", distance: 500 });

        expect(filter.filterQsos(qsos, NOW)).toEqual([qsos[0]]);
    });

    it("lets through QSOs without a report or distance", () => {
        const filter = new SpotFilter().with({ snr: -15, distance: 500 });
        const qsos = [qso({ snr: undefined, distance: undefined })];

        expect(filter.filterQsos(qsos, NOW)).toEqual(qsos);
    });

    it("hides old QSOs with the age filter", () => {
        const filter = new SpotFilter().with({ age: 30 });
        const old = qso({ date: new Date(NOW - 24 * 3_600_000) });

        expect(filter.filterQsos([qso(), old], NOW)).toHaveLength(1);
    });

    it("skips repeat QSOs with the same station, band and mode", () => {
        const filter = new SpotFilter().with({ skipDuplicates: true });
        const qsos = [qso(), qso(), qso({ band: "40M" })];

        expect(filter.filterQsos(qsos, NOW)).toEqual([qsos[0], qsos[2]]);
    });
});
