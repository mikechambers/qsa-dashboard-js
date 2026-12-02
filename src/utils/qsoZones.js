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

//the CQ or ITU zones worked, as map shapes. Pure functions, so the map hook
//only has to pass in QSOs and the zones (see screens/dashboard/map/zoneData.js)

//which QSO field holds the zone the log gave, for each zone type
const ZONE_FIELDS = {
    [GridType.CQ_ZONES]: "cqZone",
    [GridType.ITU_ZONES]: "ituZone",
};

//whether a point is inside a ring of [lon, lat] points (ray casting)
const inRing = ([x, y], ring) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
            inside = !inside;
        }
    }
    return inside;
};

//inside the outer ring and outside any holes
const inPolygon = (point, rings) =>
    rings.filter((ring) => inRing(point, ring)).length % 2 === 1;

//the number of the zone a [lon, lat] point is in, or undefined. Zones that
//cross the 180 line have longitudes past 180, so the point is also tried 360
//degrees either way
export function findZone(zones, [lon, lat]) {
    for (const x of [lon, lon + 360, lon - 360]) {
        const zone = zones.features.find((f) =>
            inPolygon([x, lat], f.geometry.coordinates),
        );
        if (zone) return zone.properties.zone;
    }
}

//a function that gives a QSO's zone (of type, a GridType), from zones, the
//type's zone polygons: the one its log gave (CQZ / ITUZ), or else the one its
//grid is in, or undefined. Remembers the grids it has looked up, as many QSOs
//share one
export function qsoZoneFinder(type, zones) {
    const field = ZONE_FIELDS[type];
    const zoneOfGrid = new Map();
    return (qso) => {
        const zone = qso[field];
        const location = qso.senderLocation;
        if (zone != null || !location) return zone ?? undefined;
        if (!zoneOfGrid.has(location.grid)) {
            zoneOfGrid.set(
                location.grid,
                findZone(zones, [location.longitude, location.latitude]),
            );
        }
        return zoneOfGrid.get(location.grid);
    };
}

//a FeatureCollection of the zones (of type, a GridType) that have a QSO in
//them, from zones, the type's zone polygons. Each has properties
//{ zone, count }. A QSO's zone is the one its log gave (CQZ / ITUZ), or else
//the one its grid is in. QSOs with neither are left out
export function getQsoZones(qsos, type, zones) {
    const counts = new Map();
    const zoneOf = qsoZoneFinder(type, zones);

    for (const qso of qsos) {
        const zone = zoneOf(qso);
        if (zone == null) continue;
        counts.set(zone, (counts.get(zone) ?? 0) + 1);
    }

    const features = zones.features
        .filter((f) => counts.has(f.properties.zone))
        .map((f) => ({
            ...f,
            properties: {
                zone: f.properties.zone,
                count: counts.get(f.properties.zone),
            },
        }));

    return { type: "FeatureCollection", features };
}
