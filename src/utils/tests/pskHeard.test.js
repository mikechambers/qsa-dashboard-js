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
import { decodeFromSpot, mergePskHeard } from "../pskHeard";

const at = (seconds) => new Date(seconds * 1000);

const report = (senderCall, seconds, band = "20m") =>
    decodeFromSpot({ senderCall, date: at(seconds), band, snr: -10 });

describe("decodeFromSpot", () => {
    it("is of the station that was heard, aged from when it was", () => {
        const decode = decodeFromSpot({
            senderCall: "K1ABC",
            receiverCall: "W6MSH",
            date: at(10),
            snr: -12,
        });

        expect(decode).toMatchObject({
            call: "K1ABC",
            receivedAt: at(10),
            snr: -12,
            locationSource: "spot",
        });
        expect(decode.kind).toBeUndefined();
    });
});

describe("mergePskHeard", () => {
    it("keeps the latest of each station, whatever order they arrive in", () => {
        const prev = mergePskHeard([report("K1ABC", 20)], [], 10);
        const next = mergePskHeard(
            [report("K1ABC", 10), report("N2DEF", 30)],
            prev,
            10,
        );

        expect(next.map((d) => [d.call, d.receivedAt])).toEqual([
            ["N2DEF", at(30)],
            ["K1ABC", at(20)],
        ]);
    });

    it("keeps a station once for each band, up to the limit", () => {
        const batch = [
            report("K1ABC", 10, "40m"),
            report("K1ABC", 20),
            report("N2DEF", 30),
        ];

        expect(mergePskHeard(batch, [], 10)).toHaveLength(3);
        expect(mergePskHeard(batch, [], 2).map((d) => d.receivedAt)).toEqual([
            at(30),
            at(20),
        ]);
    });
});
