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
export const withTxDistance = (spot, home) =>
    measure(spot, home ?? spot.senderLocation, spot.receiverLocation);

export const withRxDistance = (spot, home) =>
    measure(spot, home ?? spot.receiverLocation, spot.senderLocation);

//TX and RX spots are both kept once for each station and band
export const stationBandId = (call, band) => `${call}|${band ?? ""}`;

//the newest spot of each station on each band, up to limit. spots must be
//newest first. getCall gives a spot's station; one without a call is skipped
export function latestPerStation(spots, getCall, limit) {
    const latest = new Map();

    for (const spot of spots) {
        const call = getCall(spot);
        if (!call) continue;

        const id = stationBandId(call, spot.band);
        if (!latest.has(id)) latest.set(id, spot);
        if (latest.size >= limit) break;
    }

    return [...latest.values()];
}

//adds a batch to the spots we have, keeping the latest report from each
//receiver on each band, newest first, up to limit. Reports from PSK Reporter
//don't arrive in order, and one can be delivered twice if it matches both
//subscriptions
export const addTxSpots = (batch, prev, limit) =>
    latestPerStation(
        //this will fail if a date is ever null
        [...batch, ...prev].sort((a, b) => b.date - a.date),
        (spot) => spot.receiverCall,
        limit,
    );
