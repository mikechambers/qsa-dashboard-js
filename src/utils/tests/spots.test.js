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
import Spot from "@/models/Spot";
import { gridToLocation } from "@/utils/geo";
import { addTxSpots, withRxDistance, withTxDistance } from "@/utils/spots";

const home = gridToLocation("CM87");
const reported = gridToLocation("FN42"); //where the report says we were
const them = gridToLocation("JN18");

describe("distance", () => {
    const tx = new Spot({
        senderLocation: reported,
        receiverLocation: them,
    });
    const rx = new Spot({
        senderLocation: them,
        receiverLocation: reported,
    });

    it("is measured from home", () => {
        expect(withTxDistance(tx, home).distance).toBeGreaterThan(8500);
        expect(withRxDistance(rx, home).distance).toBe(
            withTxDistance(tx, home).distance,
        );
        expect(tx.distance).toBeUndefined();
    });

    it("is from where the report says we were, without a home", () => {
        const distance = withTxDistance(tx).distance;

        expect(distance).toBeGreaterThan(5000);
        expect(distance).toBeLessThan(6000);
        expect(withRxDistance(rx).distance).toBe(distance);
    });

    it("is unknown without both ends", () => {
        const spot = new Spot({ senderLocation: them, distance: 1 });

        expect(withRxDistance(spot).distance).toBeUndefined();
        expect(withRxDistance(new Spot(), home).distance).toBeUndefined();
    });
});

describe("addTxSpots", () => {
    const report = (sequence, seconds, receiverCall = `R${sequence}`, band) =>
        new Spot({
            sequence,
            receiverCall,
            band: band ?? "20M",
            receptionDate: new Date(seconds * 1000),
        });
    const ids = (spots) => spots.map((s) => s.sequence);

    it("puts the newest first, up to the limit", () => {
        const prev = [report(1, 10)];
        const batch = [report(2, 30), report(3, 20)];

        expect(ids(addTxSpots(batch, prev, 10))).toEqual([2, 3, 1]);
        expect(ids(addTxSpots(batch, prev, 2))).toEqual([2, 3]);
    });

    it("skips a report it already has", () => {
        const batch = [report(1, 10), report(2, 20), report(2, 20)];

        expect(ids(addTxSpots(batch, [report(1, 10)], 10))).toEqual([2, 1]);
    });

    it("keeps the latest from each receiver on each band", () => {
        const prev = [report(1, 10, "K1ABC"), report(2, 15, "K1ABC", "40M")];
        //arrives out of order, as from PSK Reporter
        const batch = [report(3, 5, "K1ABC"), report(4, 30, "K1ABC")];

        expect(ids(addTxSpots(batch, prev, 10))).toEqual([4, 2]);
    });

    it("skips a report with no receiver", () => {
        const batch = [new Spot({ sequence: 1, receptionDate: new Date() })];

        expect(addTxSpots(batch, [], 10)).toEqual([]);
    });
});
