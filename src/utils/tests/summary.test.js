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
import { getSummary } from "@/utils/summary";
import { StationType } from "@/enums/StationType";

const spot = (call, distance, countryCode) => ({
    type: StationType.TX,
    call,
    distance,
    countryCode,
    spot: { receiverCall: call, senderCall: "W6MSH" },
});

const station = (call, distance, countryCode) => ({
    type: StationType.RX,
    call,
    distance,
    countryCode,
    spot: { senderCall: call },
});

describe("getSummary", () => {
    it("counts stations and countries once, and not our own call", () => {
        const summary = getSummary(
            [
                spot("K1ABC", 100, "us"),
                spot("K1ABC", 100, "us"),
                station("K1ABC", 100, "us"),
                station("F5RXL", 900, "fr"),
            ],
            "w6msh",
        );

        expect(summary.stationCount).toBe(2);
        expect(summary.countryCount).toBe(2);
    });

    it("takes the first spot as the most recent, not an RX station", () => {
        const rows = [station("F5RXL", 900, "fr"), spot("K1ABC", 100, "us")];
        expect(getSummary(rows).mostRecentTx).toBe(rows[1]);
    });

    it("skips unknown distances for the furthest", () => {
        const summary = getSummary([
            station("N0CALL", undefined),
            station("F5RXL", 900, "fr"),
            spot("K1ABC", 100, "us"),
        ]);

        expect(summary.furthestTx.call).toBe("K1ABC");
        expect(summary.furthestRx.call).toBe("F5RXL");
    });

    it("keeps the furthest TX and furthest RX apart", () => {
        const summary = getSummary([
            spot("K1ABC", 9000, "us"),
            station("N0CALL", undefined),
            station("F5RXL", 900, "fr"),
            station("W1AW", 400, "us"),
        ]);

        expect(summary.furthestRx.call).toBe("F5RXL");
        expect(summary.furthestTx.call).toBe("K1ABC");
    });

    it("is empty with no rows", () => {
        expect(getSummary([])).toEqual({
            furthestTx: undefined,
            furthestRx: undefined,
            mostRecentTx: undefined,
            stationCount: 0,
            countryCount: 0,
        });
    });
});
