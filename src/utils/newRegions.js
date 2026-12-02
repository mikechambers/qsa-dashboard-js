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

import { GridType } from "@/enums/GridType";
import { getGridSquare } from "@/utils/radio";
import { qsoZoneFinder } from "@/utils/qsoZones";

//the grid squares or zones (type, a GridType) first worked this session: ones
//with a QSO logged this session, and no other QSO. Returns { count, qsoIds }:
//how many squares or zones, and the ids of the session QSOs in them.
//isSession says whether a QSO was logged this session. qsos should be all of
//them, not just the ones the filters leave, so a filter never makes one look
//new. zones are the type's zone polygons, needed for the zone types (without
//them, nothing is new). Uses the same lookups as the worked fill on the map,
//so the two always agree
export function getNewRegions(qsos, type, zones, isSession) {
    let regionOf;
    if (type === GridType.MAIDENHEAD) {
        regionOf = (qso) => getGridSquare(qso.senderLocation?.grid);
    } else if (zones) {
        regionOf = qsoZoneFinder(type, zones);
    } else {
        return { count: 0, qsoIds: new Set() };
    }

    //each session region, with its QSOs
    const session = new Map();
    const before = new Set();

    for (const qso of qsos) {
        const region = regionOf(qso);
        if (region == null) continue;

        if (isSession(qso)) {
            if (!session.has(region)) session.set(region, []);
            session.get(region).push(qso.id);
        } else {
            before.add(region);
        }
    }

    let count = 0;
    const qsoIds = new Set();
    for (const [region, ids] of session) {
        if (before.has(region)) continue;
        count++;
        for (const id of ids) qsoIds.add(id);
    }
    return { count, qsoIds };
}
