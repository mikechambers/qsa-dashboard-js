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

import {
    EMPTY_FEATURE_COLLECTION,
    ZONE_LABEL_LAYER,
    ZONE_LABEL_SIZE,
    ZONE_LINE_LAYER,
} from "./config";
import { addOrderedLayer } from "./layerOrder";
import { getGridTheme } from "./gridLayers";

//sets up the (empty) layers for the CQ or ITU zones: the borders, and the zone
//numbers. useZoneOverlay fills them. They look like the Maidenhead grid. Each
//border is one line, drawn once, so the see through lines don't come out
//darker where two zones meet
//labelFont: see addDistanceLayers
export function addZoneLayers(map, displayMode, labelFont) {
    const theme = getGridTheme(displayMode);

    map.addSource(ZONE_LINE_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: ZONE_LINE_LAYER,
        source: ZONE_LINE_LAYER,
        type: "line",
        paint: {
            "line-color": theme.line,
            "line-opacity": theme.lineOpacity,
            "line-width": 1,
        },
    });

    map.addSource(ZONE_LABEL_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: ZONE_LABEL_LAYER,
        source: ZONE_LABEL_LAYER,
        type: "symbol",
        layout: {
            "text-field": ["to-string", ["get", "zone"]],
            "text-font": [labelFont],
            "text-size": ZONE_LABEL_SIZE,
            //numbers that would overlap are dropped when zoomed out
            "text-allow-overlap": false,
        },
        paint: {
            "text-color": theme.label,
            "text-opacity": theme.labelOpacity,
            "text-halo-color": theme.halo,
            "text-halo-width": 1,
        },
    });
}
