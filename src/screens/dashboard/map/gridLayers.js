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

import { DisplayMode } from "@/enums/DisplayMode";
import {
    DISTANCE_LABEL_FONT,
    EMPTY_FEATURE_COLLECTION,
    GRID_LABEL_LAYER,
    GRID_LABEL_SIZE,
    GRID_LINE_LAYER,
} from "./config";
import { addOrderedLayer } from "./layerOrder";

//kept faint, so it sits behind the spots without competing with them
const GRID_PALETTE = {
    dark: {
        line: "#ffffff",
        lineOpacity: 0.15,
        label: "#ffffff",
        labelOpacity: 0.35,
        halo: "#000000",
    },
    light: {
        line: "#000000",
        lineOpacity: 0.12,
        label: "#000000",
        labelOpacity: 0.35,
        halo: "#ffffff",
    },
};

//sets up the (empty) layers for the Maidenhead grid. useGridOverlay fills them
export function addGridLayers(map, displayMode) {
    const theme =
        displayMode === DisplayMode.DARK
            ? GRID_PALETTE.dark
            : GRID_PALETTE.light;

    map.addSource(GRID_LINE_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: GRID_LINE_LAYER,
        source: GRID_LINE_LAYER,
        type: "line",
        paint: {
            "line-color": theme.line,
            "line-opacity": theme.lineOpacity,
            "line-width": 1,
        },
    });

    map.addSource(GRID_LABEL_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: GRID_LABEL_LAYER,
        source: GRID_LABEL_LAYER,
        type: "symbol",
        layout: {
            "text-field": ["get", "name"],
            "text-font": [DISTANCE_LABEL_FONT],
            "text-size": GRID_LABEL_SIZE,
            //labels that would overlap are dropped, so small cells don't
            //turn into a smear of text
            "text-allow-overlap": false,
            "text-padding": 4,
        },
        paint: {
            "text-color": theme.label,
            "text-opacity": theme.labelOpacity,
            "text-halo-color": theme.halo,
            "text-halo-width": 1,
        },
    });
}
