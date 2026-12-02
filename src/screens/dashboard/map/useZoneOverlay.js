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

import { useEffect } from "react";
import {
    EMPTY_FEATURE_COLLECTION,
    ZONE_LABEL_LAYER,
    ZONE_LINE_LAYER,
} from "./config";
import { isMapAlive } from "./mapView";
import { isZoneType, loadZones } from "./zoneData";

//draws the CQ or ITU zones (type is a GridType), or nothing if type is null.
//Zones that cross the 180 line have longitudes past 180, so they stay in one
//piece
export function useZoneOverlay(map, ready, type) {
    useEffect(() => {
        if (!map || !ready) return;

        const setData = (lines, labels) => {
            if (!isMapAlive(map)) return;
            map.getSource(ZONE_LINE_LAYER)?.setData(lines);
            map.getSource(ZONE_LABEL_LAYER)?.setData(labels);
        };

        //clear first, so switching type never shows the old zones
        setData(EMPTY_FEATURE_COLLECTION, EMPTY_FEATURE_COLLECTION);
        if (!isZoneType(type)) return;

        let cancelled = false;
        loadZones(type)
            .then(({ lines, labels }) => {
                if (!cancelled) setData(lines, labels);
            })
            .catch((error) => console.error("Could not load zones", error));

        return () => {
            cancelled = true;
        };
    }, [map, ready, type]);
}
