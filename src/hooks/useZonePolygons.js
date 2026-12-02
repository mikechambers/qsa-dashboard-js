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

import { useEffect, useState } from "react";
import {
    getLoadedZones,
    isZoneType,
    loadZones,
} from "@/screens/dashboard/map/zoneData";

//a grid type's zone polygons, or undefined until they load, or for a type
//that isn't zones (or null). Usually loaded already, for the zone overlay
export function useZonePolygons(type) {
    //only used to render again once they load
    const [, setLoads] = useState(0);

    useEffect(() => {
        if (!isZoneType(type) || getLoadedZones(type)) return;

        let cancelled = false;
        loadZones(type)
            .then(() => {
                if (!cancelled) setLoads((n) => n + 1);
            })
            .catch((error) => console.error("Could not load zones", error));
        return () => {
            cancelled = true;
        };
    }, [type]);

    //read here rather than kept in state, so they're there on the first
    //render when the overlay loaded them already
    return isZoneType(type) ? getLoadedZones(type)?.polygons : undefined;
}
