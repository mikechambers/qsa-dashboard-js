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
import { gridToLocation } from "../geo";
import { addSeenSpots, withHeardDistance, withSeenDistance } from "../spots";

const home = gridToLocation("CM87");
const reported = gridToLocation("FN42"); //where the report says we were
const them = gridToLocation("JN18");

describe("distance", () => {
    const seen = new Spot({
        senderLocation: reported,
        receiverLocation: them,
    });
    const heard = new Spot({
        senderLocation: them,
        receiverLocation: reported,
    });

    it("is measured from home", () => {
        expect(withSeenDistance(seen, home).distance).toBeGreaterThan(8500);
        expect(withHeardDistance(heard, home).distance).toBe(
            withSeenDistance(seen, home).distance,
        );
        expect(seen.distance).toBeUndefined();
    });

    it("is from where the report says we were, without a home", () => {
        const distance = withSeenDistance(seen).distance;

        expect(distance).toBeGreaterThan(5000);
        expect(distance).toBeLessThan(6000);
        expect(withHeardDistance(heard).distance).toBe(distance);
    });

    it("is unknown without both ends", () => {
        const spot = new Spot({ senderLocation: them, distance: 1 });

        expect(withHeardDistance(spot).distance).toBeUndefined();
        expect(withHeardDistance(new Spot(), home).distance).toBeUndefined();
    });
});

describe("addSeenSpots", () => {
    const report = (sequence, seconds) =>
        new Spot({ sequence, receptionDate: new Date(seconds * 1000) });
    const ids = (spots) => spots.map((s) => s.sequence);

    it("puts the newest first, up to the limit", () => {
        const prev = [report(1, 10)];
        const batch = [report(2, 30), report(3, 20)];

        expect(ids(addSeenSpots(batch, prev, 10))).toEqual([2, 3, 1]);
        expect(ids(addSeenSpots(batch, prev, 2))).toEqual([2, 3]);
    });

    it("skips a report it already has", () => {
        const batch = [report(1, 10), report(2, 20), report(2, 20)];

        expect(ids(addSeenSpots(batch, [report(1, 10)], 10))).toEqual([2, 1]);
    });
});
