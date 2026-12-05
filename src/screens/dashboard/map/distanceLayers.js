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
    DISTANCE_LABEL_LAYER,
    DISTANCE_LABEL_SIZE,
    DISTANCE_RANGE_LAYER,
    FURTHEST_RANGE_LAYER,
    RX_LABEL_LAYER,
    RX_RANGE_LAYER,
    EMPTY_FEATURE_COLLECTION,
    DISTANCE_RING_WIDTH,
    DISTANCE_RING_DASHES,
    FURTHEST_RING_WIDTH,
} from "./config";
import { MAP_DISTANCE_RING_PALETTE } from "@/consts/config";
import { addOrderedLayer } from "./layerOrder";

//adds the layers for the distance rings and their labels. They are filled in
//by useDistanceBands and RxRangeLayer
//labelFont is the label font, which has to exist in the map style (see
//getLabelFont)
export function addDistanceLayers(map, displayMode, labelFont) {
    const theme = MAP_DISTANCE_RING_PALETTE[displayMode];

    map.addSource(DISTANCE_RANGE_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: DISTANCE_RANGE_LAYER,
        source: DISTANCE_RANGE_LAYER,
        type: "line",
        paint: {
            "line-color": theme.ring,
            "line-opacity": theme.ringOpacity,
            "line-width": DISTANCE_RING_WIDTH,
            "line-dasharray": DISTANCE_RING_DASHES,
        },
    });

    //ring that always matches the furthest spot
    map.addSource(FURTHEST_RANGE_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: FURTHEST_RANGE_LAYER,
        source: FURTHEST_RANGE_LAYER,
        type: "line",
        paint: {
            "line-color": theme.furthestTx,
            "line-opacity": theme.furthestTxOpacity,
            "line-width": FURTHEST_RING_WIDTH,
        },
    });

    //distance labels for rings
    map.addSource(DISTANCE_LABEL_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: DISTANCE_LABEL_LAYER,
        source: DISTANCE_LABEL_LAYER,
        type: "symbol",
        layout: {
            "text-field": ["get", "label"],
            "text-font": [labelFont],
            "text-size": DISTANCE_LABEL_SIZE,
            "text-allow-overlap": true,
            //furthest label wins if two sit close together
            "symbol-sort-key": ["match", ["get", "kind"], "furthest", 0, 1],
        },
        paint: {
            "text-color": theme.label,
        },
    });

    //ring for the furthest station heard, filled in by RxRangeLayer
    map.addSource(RX_RANGE_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: RX_RANGE_LAYER,
        source: RX_RANGE_LAYER,
        type: "line",
        paint: {
            "line-color": theme.furthestRx,
            "line-opacity": theme.furthestRxOpacity,
            "line-width": FURTHEST_RING_WIDTH,
        },
    });

    map.addSource(RX_LABEL_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: RX_LABEL_LAYER,
        source: RX_LABEL_LAYER,
        type: "symbol",
        layout: {
            "text-field": ["get", "label"],
            "text-font": [labelFont],
            "text-size": DISTANCE_LABEL_SIZE,
            "text-allow-overlap": true,
        },
        paint: {
            "text-color": theme.label,
        },
    });
}
