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
import { topologyToGeoJSON, topologyToLines } from "@/utils/topology";

//each zone file is its own chunk, only downloaded the first time it is shown
//(made by scripts/make-zones.mjs)
const ZONE_FILES = {
    [GridType.CQ_ZONES]: () => import("@/data/cqZones.json"),
    [GridType.ITU_ZONES]: () => import("@/data/ituZones.json"),
};

//whether a grid type is one of the zone types
export const isZoneType = (type) => Boolean(ZONE_FILES[type]);

//each type's zones, as they load
const loaded = new Map();
//and once they have, so they can be used without waiting
const ready = new Map();

//a type's zones (as loadZones gives), or undefined if they haven't loaded yet
export const getLoadedZones = (type) => ready.get(type);

//the CQ or ITU zones (type is a GridType), loaded once and shared by the zone
//overlay and the worked zones:
//  lines: each border once, so shared borders aren't drawn twice
//  labels: a point for each zone's number, where the data puts it
//  polygons: each zone's shape, with properties { zone }
export const loadZones = (type) => {
    if (!loaded.has(type)) {
        const promise = ZONE_FILES[type]().then(({ default: topology }) => {
            const zones = {
                lines: topologyToLines(topology),
                labels: {
                    type: "FeatureCollection",
                    features: topology.objects.zones.geometries.map((g) => ({
                        type: "Feature",
                        properties: { zone: g.properties.zone },
                        geometry: {
                            type: "Point",
                            coordinates: g.properties.label,
                        },
                    })),
                },
                polygons: topologyToGeoJSON(topology, "zones"),
            };
            ready.set(type, zones);
            return zones;
        });
        //a failed download can be tried again next time
        promise.catch(() => loaded.delete(type));
        loaded.set(type, promise);
    }
    return loaded.get(type);
};
