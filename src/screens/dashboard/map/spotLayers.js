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
    LOCATION_COLOR,
    SPOT_LAYER,
    CONNECTION_LINE_LAYER,
    CONNECTION_POINT_LAYER,
    CIRCLE_RADIUS,
    CIRCLE_STROKE,
    RX_SPOT_LAYER,
    QSO_LAYER,
    RX_SPOT_LINE_SOURCE,
    RX_SPOT_CALLING_LINE_LAYER,
    RX_SPOT_WORKING_LINE_LAYER,
    RX_SPOT_LINE_COLOR,
    CONNECTION_POINT_RADIUS,
    CONNECTION_LINE_WIDTH,
    CONNECTION_LINE_DASHES,
    CALLING_LINE_WIDTH,
    CALLING_LINE_DASHES,
    WORKING_LINE_WIDTH,
} from "./config";
import { addRxSpotIcons, ICON_PADDING } from "./rxSpotIcons";
import { addQsoIcons } from "./qsoIcon";
import { addOrderedLayer } from "./layerOrder";

//adds the layers to draw the spot graphics on
//doesn't draw to them yet.
export function addSpotLayer(map) {
    map.addSource(SPOT_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
        promoteId: "spotId",
    });

    addOrderedLayer(map, {
        id: SPOT_LAYER,
        source: SPOT_LAYER,
        type: "circle",
        //spots from the same station are on the same point, newest on top
        layout: { "circle-sort-key": ["get", "time"] },
        paint: {
            "circle-radius": CIRCLE_RADIUS,
            "circle-color": ["get", "color"],
            "circle-stroke-width": CIRCLE_STROKE,
            "circle-stroke-color": "white",
        },
    });
}

//adds the layer for QSO markers
export function addQsoLayer(map) {
    addQsoIcons(map);

    map.addSource(QSO_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: QSO_LAYER,
        source: QSO_LAYER,
        type: "symbol",
        layout: {
            "icon-image": ["get", "icon"],
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            //QSOs with the same station are on the same point, newest on top
            "symbol-sort-key": ["get", "time"],
        },
    });
}

//adds a layer for drawing a connection line, from home to what is selected
export function addConnectionLineLayer(map) {
    map.addSource(CONNECTION_LINE_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    //the layer we draw the line into. empty until something is selected.
    addOrderedLayer(map, {
        id: CONNECTION_LINE_LAYER,
        type: "line",
        layout: { "line-cap": "round" },
        source: CONNECTION_LINE_LAYER,
        paint: {
            "line-color": LOCATION_COLOR,
            "line-width": CONNECTION_LINE_WIDTH,
            "line-opacity": 1.0,
            "line-dasharray": CONNECTION_LINE_DASHES,
        },
    });
}

//adds the layer for drawing the point on the connection
export function addConnectionPointLayer(map) {
    map.addSource(CONNECTION_POINT_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: CONNECTION_POINT_LAYER,
        source: CONNECTION_POINT_LAYER,
        type: "circle",
        paint: {
            "circle-radius": CONNECTION_POINT_RADIUS,
            "circle-color": LOCATION_COLOR,
            "circle-stroke-width": 0,
        },
    });
}

//adds the lines from home to stations calling us or being worked
export function addRxSpotLineLayers(map) {
    map.addSource(RX_SPOT_LINE_SOURCE, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    //dashes can't vary by feature, so there is a layer for each kind of line
    addOrderedLayer(map, {
        id: RX_SPOT_CALLING_LINE_LAYER,
        source: RX_SPOT_LINE_SOURCE,
        type: "line",
        filter: ["!", ["get", "working"]],
        layout: { "line-cap": "round" },
        paint: {
            "line-color": RX_SPOT_LINE_COLOR,
            "line-width": CALLING_LINE_WIDTH,
            "line-dasharray": CALLING_LINE_DASHES,
        },
    });

    addOrderedLayer(map, {
        id: RX_SPOT_WORKING_LINE_LAYER,
        source: RX_SPOT_LINE_SOURCE,
        type: "line",
        filter: ["get", "working"],
        layout: { "line-cap": "round" },
        paint: {
            "line-color": RX_SPOT_LINE_COLOR,
            "line-width": WORKING_LINE_WIDTH,
        },
    });
}

//adds the layer for the stations WSJT-X is hearing
export function addRxSpotLayer(map) {
    addRxSpotIcons(map);

    map.addSource(RX_SPOT_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: RX_SPOT_LAYER,
        source: RX_SPOT_LAYER,
        type: "symbol",
        layout: {
            "icon-image": ["get", "icon"],
            //the tip of the teardrop is on the station
            "icon-anchor": "bottom",
            "icon-offset": [0, ICON_PADDING],
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            //higher is drawn on top
            "symbol-sort-key": ["get", "order"],
        },
    });
}
