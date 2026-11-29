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

//helpers for lists of Spots

import { distanceOnEarth } from "@ham2k/lib-geo-tools";

const measure = (spot, from, to) =>
    spot.with({
        distance: from && to ? distanceOnEarth(from, to) : undefined,
    });

//copies with their distance measured from home, where we are now. Without a
//home, from where the report says we were
export const withSeenDistance = (spot, home) =>
    measure(spot, home ?? spot.senderLocation, spot.receiverLocation);

export const withHeardDistance = (spot, home) =>
    measure(spot, home ?? spot.receiverLocation, spot.senderLocation);

//adds a batch to the spots we have, newest first, up to limit. A report we
//already have is skipped, as one can be delivered twice if it matches both
//subscriptions
export function addSeenSpots(batch, prev, limit) {
    const known = new Set(prev.map((spot) => spot.sequence));
    const added = batch.filter((spot) => {
        if (known.has(spot.sequence)) return false;
        known.add(spot.sequence);
        return true;
    });

    //this will fail if a date is ever null
    return [...added, ...prev].sort((a, b) => b.date - a.date).slice(0, limit);
}
