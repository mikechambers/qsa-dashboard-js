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

//works out when to sound the new CQ alert: a CQ that has just been heard,
//from a grid square not in the log (the + on its map pin), drawn on the
//visible part of the map. Each callsign alerts at most once every
//CQ_ALERT_COOLDOWN_MS, whatever grid it sends

import { SpotType } from "@/enums/SpotType";
import { isNewGrid } from "@/utils/qsos";
import { rxSpotKey } from "@/utils/selection";

//when each RX spot status was last heard, by key, so the next update can
//tell what is new
export const getHeardTimes = (rxSpotStatuses) =>
    new Map(
        rxSpotStatuses.map(({ spot }) => [
            rxSpotKey(spot.senderCall, spot.band),
            spot.date.getTime(),
        ]),
    );

//whether an RX spot status was heard since heardTimes (from getHeardTimes)
//was made: a station and band not in it, or heard again since
export const isFresh = ({ spot }, heardTimes) =>
    heardTimes.get(rxSpotKey(spot.senderCall, spot.band)) !==
    spot.date.getTime();

//whether [lng, lat] is inside bounds ({ west, south, east, north }, as from
//the map's getBounds). East can be past 180 and west before -180 when the
//world repeats across the map, so each copy of the point is tried
export const isInBounds = ([lng, lat], { west, south, east, north }) => {
    if (lat < south || lat > north) return false;

    return [-360, 0, 360].some((offset) => {
        const x = lng + offset;
        return x >= west && x <= east;
    });
};

//the callsigns to alert for. rxSpotStatuses are the ones the map shows (they
//pass the filters). heardTimes is from the previous update. lastAlerts is
//callsign => when it last alerted. isVisible says whether a status is in view
export function getCqAlertCalls(
    rxSpotStatuses,
    { heardTimes, workedGrids, lastAlerts, isVisible, now, cooldownMs },
) {
    const calls = new Set();

    for (const rxSpotStatus of rxSpotStatuses) {
        const { type, spot } = rxSpotStatus;
        const call = spot.senderCall;

        if (type !== SpotType.CQ) continue;
        if (!isFresh(rxSpotStatus, heardTimes)) continue;
        if (!isNewGrid(spot.senderLocation?.grid, workedGrids)) continue;

        const last = lastAlerts.get(call);
        if (last !== undefined && now - last < cooldownMs) continue;

        if (!isVisible(rxSpotStatus)) continue;

        calls.add(call);
    }

    return [...calls];
}
