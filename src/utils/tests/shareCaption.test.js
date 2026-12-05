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
import { TimeMode } from "@/enums/TimeMode";
import { UnitType } from "@/enums/UnitType";
import {
    formatRange,
    formatReport,
    getShareCaption,
    getShareText,
} from "@/utils/shareCaption";

const date = new Date("2026-12-04T18:22:00Z");
const base = {
    myCall: "W6MSH",
    grid: "CM87",
    unitType: UnitType.METRIC,
    timeMode: TimeMode.UTC,
};

const row = (type, extra = {}) => ({
    type,
    call: "3D2USU",
    date,
    dxcc: { shortName: "Fiji" },
    location: { grid: "RH82" },
    distance: 8808,
    band: "20M",
    mode: "FT8",
    ...extra,
});

describe("formatReport", () => {
    it("signs the report", () => {
        expect(formatReport(6)).toBe("+6 dB");
        expect(formatReport(-16)).toBe("-16 dB");
        expect(formatReport(0)).toBe("0 dB");
    });
});

describe("formatRange", () => {
    it("shows the date once when both times are on it", () => {
        expect(
            formatRange(
                new Date("2026-12-04T18:00:00Z"),
                new Date("2026-12-04T18:44:00Z"),
                TimeMode.UTC,
            ),
        ).toBe("Dec 4, 2026 18:00–18:44 UTC");
    });

    it("shows both dates when they differ", () => {
        expect(
            formatRange(
                new Date("2026-12-03T23:10:00Z"),
                new Date("2026-12-04T01:20:00Z"),
                TimeMode.UTC,
            ),
        ).toBe("Dec 3, 2026 23:10 – Dec 4, 2026 01:20 UTC");
    });
});

describe("getShareCaption with a row", () => {
    it("describes a QSO with both reports", () => {
        const caption = getShareCaption({
            ...base,
            row: row(SpotType.QSO, {
                youHearThem: { snr: -16 },
                theyHearYou: { snr: 6 },
            }),
        });

        expect(caption.title).toBe("W6MSH worked 3D2USU");
        expect(caption.details).toEqual([
            "Fiji",
            "RH82",
            "8,808 km",
            "20m FT8",
            "sent -16 dB",
            "rcvd +6 dB",
            "Dec 4, 2026 18:22 UTC",
        ]);
    });

    it("says who heard who", () => {
        const tx = getShareCaption({
            ...base,
            row: row(SpotType.TX, { theyHearYou: { snr: 6 } }),
        });
        expect(tx.title).toBe("3D2USU heard W6MSH");
        expect(tx.details).toContain("+6 dB");

        const rx = getShareCaption({
            ...base,
            row: row(SpotType.RX, { youHearThem: { snr: -16 } }),
        });
        expect(rx.title).toBe("W6MSH heard 3D2USU");
        expect(rx.details).toContain("-16 dB");
    });

    it("names a CQ and a CQ DX", () => {
        expect(getShareCaption({ ...base, row: row(SpotType.CQ) }).title).toBe(
            "W6MSH heard 3D2USU calling CQ",
        );
        expect(
            getShareCaption({ ...base, row: row(SpotType.CQ, { dx: true }) })
                .title,
        ).toBe("W6MSH heard 3D2USU calling CQ DX");
    });

    it("leaves out what isn't known", () => {
        const caption = getShareCaption({
            ...base,
            row: {
                type: SpotType.QSO,
                call: "K1ABC",
                date,
                band: "40M",
            },
        });

        expect(caption.details).toEqual(["40m", "Dec 4, 2026 18:22 UTC"]);
    });

    it("uses the distance units being shown", () => {
        const caption = getShareCaption({
            ...base,
            unitType: UnitType.IMPERIAL,
            row: row(SpotType.TX, { distance: 1000 }),
        });

        expect(caption.details).toContain("621 mi");
    });
});

describe("getShareCaption for the whole map", () => {
    const rows = [
        row(SpotType.TX, {
            call: "VK3DEF",
            distance: 12598,
            date: new Date("2026-12-04T18:44:00Z"),
        }),
        row(SpotType.TX, {
            call: "K6ABC",
            distance: 100,
            date: new Date("2026-12-04T18:00:00Z"),
        }),
        row(SpotType.CQ, { call: "ZS6ABC", distance: 16950 }),
        //a QSO from years ago doesn't stretch the time range
        row(SpotType.QSO, { date: new Date("2019-01-01T00:00:00Z") }),
    ];

    it("counts, finds the furthest and gives the time range", () => {
        const caption = getShareCaption({ ...base, rows });

        expect(caption.title).toBe("W6MSH · CM87");
        expect(caption.details).toEqual([
            "2 TX spots",
            "1 CQ",
            "1 QSO",
            "furthest TX 12,598 km VK3DEF",
            "furthest RX 16,950 km ZS6ABC",
            "Dec 4, 2026 18:00–18:44 UTC",
        ]);
    });

    it("says when there is nothing yet", () => {
        expect(getShareCaption({ ...base }).details).toEqual(["No spots yet"]);
    });
});

describe("getShareText", () => {
    it("joins the caption into one line", () => {
        expect(
            getShareText({
                title: "W6MSH worked 3D2USU",
                details: ["Fiji", "20m FT8"],
            }),
        ).toBe("W6MSH worked 3D2USU · Fiji · 20m FT8");
    });
});

describe("getShareCaption banner", () => {
    it("lays out a QSO", () => {
        const { banner } = getShareCaption({
            ...base,
            row: row(SpotType.QSO, {
                youHearThem: { snr: -4 },
                theyHearYou: { snr: 14 },
            }),
        });

        expect(banner).toEqual({
            type: SpotType.QSO,
            tag: "QSO",
            call: "3D2USU",
            subtitle: "Fiji · RH82 · worked by W6MSH",
            stats: [
                { label: "Distance", value: "8,808", unit: "km" },
                {
                    label: "Band",
                    band: "20M",
                    mode: "FT8",
                    frequency: "",
                },
                { label: "Sent", value: "-4", unit: "dB", snr: -4 },
                { label: "Rcvd", value: "+14", unit: "dB", snr: 14 },
            ],
            date: "Dec 4, 2026",
            time: "18:22 UTC",
        });
    });

    it("adds the zones and frequency when they are known", () => {
        const { banner } = getShareCaption({
            ...base,
            row: row(SpotType.QSO, {
                dxcc: { shortName: "USA", ituZone: 8, cqZone: 5 },
                location: { grid: "EN54" },
                frequency: 7_075_000,
            }),
        });

        expect(banner.subtitle).toBe(
            "USA · EN54 · ITU 8 · CQ 5 · worked by W6MSH",
        );
        expect(banner.stats.find((s) => s.label === "Band").frequency).toBe(
            "7.075",
        );
    });

    it("names a spot's reports TX and RX", () => {
        const { banner } = getShareCaption({
            ...base,
            row: row(SpotType.TX, {
                theyHearYou: { snr: -3 },
                youHearThem: { snr: -10 },
            }),
        });

        expect(banner.subtitle).toBe("Fiji · RH82 · heard W6MSH");
        expect(banner.stats.map((s) => s.label)).toEqual([
            "Distance",
            "Band",
            "TX",
            "RX",
        ]);
    });

    it("tags a CQ DX", () => {
        const { banner } = getShareCaption({
            ...base,
            row: row(SpotType.CQ, { dx: true }),
        });

        expect(banner.tag).toBe("CQ DX");
        expect(banner.subtitle).toBe("Fiji · RH82 · heard by W6MSH");
    });

    it("sums up the whole map", () => {
        const { banner } = getShareCaption({
            ...base,
            rows: [
                row(SpotType.TX, {
                    call: "VK3DEF",
                    distance: 12598,
                    date: new Date("2026-12-04T18:44:00Z"),
                }),
                row(SpotType.TX, {
                    call: "K6ABC",
                    distance: 100,
                    band: "40M",
                    date: new Date("2026-12-04T18:00:00Z"),
                }),
            ],
        });

        expect(banner).toEqual({
            call: "W6MSH",
            subtitle: "CM87 · 40m · 20m",
            stats: [
                { label: "TX spots", value: "2" },
                {
                    label: "Furthest TX",
                    value: "12,598",
                    unit: "km",
                    call: "VK3DEF",
                },
            ],
            date: "Dec 4, 2026",
            time: "18:00–18:44 UTC",
        });
    });

    it("names the bands only when there are few", () => {
        const bands = ["40M", "10M", "20M"];
        const { banner } = getShareCaption({
            ...base,
            rows: bands.map((band) => row(SpotType.TX, { band })),
        });
        expect(banner.subtitle).toBe("CM87");

        const two = getShareCaption({
            ...base,
            rows: ["20M", "40M"].map((band) => row(SpotType.TX, { band })),
        });
        expect(two.banner.subtitle).toBe("CM87 · 40m · 20m");
    });

    it("says when there is nothing yet", () => {
        const { banner } = getShareCaption({ ...base });

        expect(banner.stats).toEqual([{ label: "Spots", value: "None yet" }]);
        expect(banner.date).toBeUndefined();
    });
});
