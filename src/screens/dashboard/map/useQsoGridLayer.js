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
import { GridType } from "@/enums/GridType";
import { getQsoGridSquares } from "@/utils/qsoGrids";
import { getQsoZones } from "@/utils/qsoZones";
import { EMPTY_FEATURE_COLLECTION, QSO_GRID_LAYER } from "./config";
import { isMapAlive } from "./mapView";
import { getLoadedZones, isZoneType, loadZones } from "./zoneData";

//fills in the parts of the grid that have a QSO in them: Maidenhead squares,
//or CQ or ITU zones, for type (a GridType, or null for none). qsos are the ones
//the filters leave, so the fill follows them
export function useQsoGridLayer(map, ready, qsos, type) {
    useEffect(() => {
        if (!map || !ready) return;

        const setData = (data) => {
            if (isMapAlive(map)) map.getSource(QSO_GRID_LAYER)?.setData(data);
        };

        if (type === GridType.MAIDENHEAD) {
            setData(getQsoGridSquares(qsos));
            return;
        }

        if (!isZoneType(type)) {
            setData(EMPTY_FEATURE_COLLECTION);
            return;
        }

        //usually loaded already, for the zone overlay. Then the fill is
        //swapped in one go, so it doesn't flicker when the QSOs change (every
        //few seconds with an age filter)
        const zones = getLoadedZones(type);
        if (zones) {
            setData(getQsoZones(qsos, type, zones.polygons));
            return;
        }

        //not loaded yet: clear, so switching type never shows the old fill,
        //and fill in once it has
        setData(EMPTY_FEATURE_COLLECTION);
        let cancelled = false;
        loadZones(type)
            .then(({ polygons }) => {
                if (!cancelled) setData(getQsoZones(qsos, type, polygons));
            })
            .catch((error) =>
                console.error("Could not load zones for worked zones", error),
            );

        return () => {
            cancelled = true;
        };
    }, [map, ready, qsos, type]);
}
