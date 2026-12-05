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
    EMPTY_FEATURE_COLLECTION,
    GRID_LABEL_LAYER,
    GRID_LABEL_SIZE,
    GRID_LINE_LAYER,
    QSO_GRID_EDGE_LAYER,
    QSO_GRID_LAYER,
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
        //grid squares with a QSO: a faint fill and a thin edge, neutral so
        //the colored QSO markers carry the color. The edge is solid, as
        //squares side by side draw their shared edge twice, which a see
        //through line would show as darker
        qso: "#ffffff",
        qsoFillOpacity: 0.06,
        qsoEdge: "#77787c",
    },
    light: {
        line: "#000000",
        lineOpacity: 0.12,
        label: "#000000",
        labelOpacity: 0.35,
        halo: "#ffffff",
        qso: "#000000",
        qsoFillOpacity: 0.06,
        qsoEdge: "#a6a6a6",
    },
};

//also used by the CQ and ITU zones (zoneLayers.js), so all grids look the same
export const getGridTheme = (displayMode) =>
    displayMode === DisplayMode.DARK ? GRID_PALETTE.dark : GRID_PALETTE.light;

//sets up the (empty) layers for the Maidenhead grid. useGridOverlay fills them
//labelFont: see addDistanceLayers
export function addGridLayers(map, displayMode, labelFont) {
    const theme = getGridTheme(displayMode);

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
            "text-font": [labelFont],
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

//sets up the (empty) layers for the grid squares with a QSO in them: a fill
//and an edge, sharing one source. useQsoGridLayer fills it
export function addQsoGridLayer(map, displayMode) {
    const theme = getGridTheme(displayMode);

    map.addSource(QSO_GRID_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: QSO_GRID_LAYER,
        source: QSO_GRID_LAYER,
        type: "fill",
        paint: {
            "fill-color": theme.qso,
            "fill-opacity": theme.qsoFillOpacity,
        },
    });

    addOrderedLayer(map, {
        id: QSO_GRID_EDGE_LAYER,
        source: QSO_GRID_LAYER,
        type: "line",
        paint: {
            "line-color": theme.qsoEdge,
            "line-width": 1,
        },
    });
}
