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

import { DisplayMode } from "../../../enums/DisplayMode";
import {
    ElevationValue,
    getTwilightGeoJSON,
    getNightGeoJSON,
    getDayGeoJSON,
} from "@/lib/twilight";
import {
    DAY_LAYER,
    EMPTY_FEATURE_COLLECTION,
    NIGHT_LAYER,
    TWILIGHT_LINES_LAYER,
} from "./config";
import { addOrderedLayer } from "./layerOrder";

//settings on how to draw grey line shapes. One for night and one for day.
//and settings for light / dark modes.
const TWILIGHT_PALETTE = {
    dark: {
        fill: "#1b2f7a",
        fillOpacity: 0, // night shading off in dark mode
        dayFill: "#ffffff",
        dayFillOpacity: 0.08,
        line: "#55555555",
        lineWidth: 1.0,
        //by ElevationValue name. The grey line itself is the strongest
        lineOpacity: {
            HORIZON: 1,
            CIVIL: 0.9,
            NAUTICAL: 0.8,
            ASTRONOMICAL: 0.6,
        },
    },
    light: {
        fill: "#000000",
        fillOpacity: 0.1,
        dayFill: "#ffffff",
        dayFillOpacity: 0, //day off in light mode
        line: "#AAAAAA55",
        lineWidth: 1,
        lineOpacity: {
            HORIZON: 0.9,
            CIVIL: 0.7,
            NAUTICAL: 0.6,
            ASTRONOMICAL: 0.45,
        },
    },
};

//a MapLibre expression picking a value for each line by its elevation.
//values is { [ElevationValue name]: value }. The features only have the
//elevation in degrees, so compare with that. "case" rather than "match", as
//match only works with whole numbers, and the horizon is -0.83
const byElevation = (values, fallback) => [
    "case",
    ...Object.entries(values).flatMap(([name, value]) => [
        ["==", ["get", "elevation"], ElevationValue.getValue(name)],
        value,
    ]),
    fallback,
];

//this function initializes layers need to draw greylines graphics
//they don't actually draw it, just set up the layers
export function addGreylineLayers(map, displayMode) {
    const theme =
        displayMode === DisplayMode.DARK
            ? TWILIGHT_PALETTE.dark
            : TWILIGHT_PALETTE.light;

    /******** GREYLINE DAY LAYER ***********/
    map.addSource(DAY_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });

    addOrderedLayer(map, {
        id: DAY_LAYER,
        type: "fill",
        source: DAY_LAYER,
        paint: {
            "fill-color": theme.dayFill,
            "fill-opacity": theme.dayFillOpacity,
            "fill-antialias": false,
        },
    });

    /******** GREYLINE NIGHT LAYER ***********/
    map.addSource(NIGHT_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });
    addOrderedLayer(map, {
        id: NIGHT_LAYER,
        type: "fill",
        source: NIGHT_LAYER,
        paint: {
            "fill-color": theme.fill,
            "fill-opacity": theme.fillOpacity,
            "fill-antialias": false,
        },
    });

    /******** GREYLINE LINES LAYER ***********/

    //lines in between the sections
    map.addSource(TWILIGHT_LINES_LAYER, {
        type: "geojson",
        data: EMPTY_FEATURE_COLLECTION,
    });
    addOrderedLayer(map, {
        id: TWILIGHT_LINES_LAYER,
        type: "line",
        source: TWILIGHT_LINES_LAYER,
        paint: {
            "line-color": theme.line,
            //the grey line itself is drawn wider
            "line-width": byElevation(
                { [ElevationValue.HORIZON]: theme.lineWidth + 1 },
                theme.lineWidth,
            ),
            "line-opacity": byElevation(
                theme.lineOpacity,
                theme.lineOpacity.ASTRONOMICAL,
            ),
        },
    });
}

//clear all graphics (for when they disable greyline viewing)
export function clearGreyline(map) {
    map.getSource(TWILIGHT_LINES_LAYER)?.setData(EMPTY_FEATURE_COLLECTION);
    map.getSource(NIGHT_LAYER)?.setData(EMPTY_FEATURE_COLLECTION);
    map.getSource(DAY_LAYER)?.setData(EMPTY_FEATURE_COLLECTION);
}

//this is what actually draws the greylines. Dynamically generating
//base on time of day / where the sun is.
export function updateGreyline(map, settings) {
    const now = new Date();

    map.getSource(TWILIGHT_LINES_LAYER)?.setData(
        getTwilightGeoJSON(now, settings.elevationValues),
    );
    map.getSource(NIGHT_LAYER)?.setData(
        getNightGeoJSON(now, settings.elevationValues),
    );
    map.getSource(DAY_LAYER)?.setData(
        getDayGeoJSON(now, settings.elevationValues),
    );
}
