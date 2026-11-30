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

import { Platform } from "@/enums/Platform";
import { SpotType } from "@/enums/SpotType";
import { PLATFORM } from "@/utils/platform";

//empty featurecollection to use to clear layers
export const EMPTY_FEATURE_COLLECTION = {
    type: "FeatureCollection",
    features: [],
};

//map layer ids. A layer with a source of its own uses its id for the source
//too. Sources shared by more than one layer end in _SOURCE
export const SPOT_LAYER = "SPOT_LAYER";
export const RX_SPOT_LAYER = "RX_SPOT_LAYER";
//line and end point from home to the selected spot
export const CONNECTION_LINE_LAYER = "CONNECTION_LINE_LAYER";
export const CONNECTION_POINT_LAYER = "CONNECTION_POINT_LAYER";
//lines from home to stations calling us (dashed) and being worked (solid)
export const RX_SPOT_LINE_SOURCE = "RX_SPOT_LINE_SOURCE";
export const RX_SPOT_CALLING_LINE_LAYER = "RX_SPOT_CALLING_LINE_LAYER";
export const RX_SPOT_WORKING_LINE_LAYER = "RX_SPOT_WORKING_LINE_LAYER";
//distance rings and their labels
export const DISTANCE_RANGE_LAYER = "DISTANCE_RANGE_LAYER";
export const FURTHEST_RANGE_LAYER = "FURTHEST_RANGE_LAYER";
export const DISTANCE_LABEL_LAYER = "DISTANCE_LABEL_LAYER";
export const RX_RANGE_LAYER = "RX_RANGE_LAYER";
export const RX_LABEL_LAYER = "RX_LABEL_LAYER";
//grey line
export const DAY_LAYER = "DAY_LAYER";
export const NIGHT_LAYER = "NIGHT_LAYER";
export const TWILIGHT_LINES_LAYER = "TWILIGHT_LINES_LAYER";

//the order the layers are drawn in, bottom first. Layers are put in this order
//whatever order they are added in (see addOrderedLayer)
export const LAYER_ORDER = [
    //grey line
    DAY_LAYER,
    NIGHT_LAYER,
    TWILIGHT_LINES_LAYER,
    //lines from home to stations calling us or being worked
    RX_SPOT_CALLING_LINE_LAYER,
    RX_SPOT_WORKING_LINE_LAYER,
    //distance rings and their labels
    DISTANCE_RANGE_LAYER,
    FURTHEST_RANGE_LAYER,
    DISTANCE_LABEL_LAYER,
    RX_RANGE_LAYER,
    RX_LABEL_LAYER,
    //TX spots
    SPOT_LAYER,
    //line and end point to the selected spot
    CONNECTION_LINE_LAYER,
    CONNECTION_POINT_LAYER,
    //RX spot pins, on top of everything
    RX_SPOT_LAYER,
];

export const LOCATION_COLOR = "#1c7ed6";
//color of the lines from home to stations calling us or being worked
export const RX_SPOT_LINE_COLOR = "#c2255c";
//colors for the type of station. Not signal strength colors, so they aren't
//mistaken for spots
export const SPOT_TYPE_COLORS = {
    [SpotType.CQ]: "#9c36b5",
    [SpotType.RX]: "#2f63a6",
    [SpotType.TX]: "#495057",
};
export const DISTANCE_LABEL_SIZE = 12;
//the font has to exist in the map style. The offline fonts have no Bold
export const DISTANCE_LABEL_FONT =
    PLATFORM === Platform.DESKTOP ? "Noto Sans Medium" : "Noto Sans Bold";

export const CIRCLE_RADIUS = 6;
export const CIRCLE_STROKE = 2;
//the dot where the line to the selected spot ends
export const CONNECTION_POINT_RADIUS = 4;
export const DEFAULT_ZOOM = 3;
//zoom when centering on home
export const HOME_ZOOM = 4;

//fitting a path from home into view. Extra room on top, so the spot isn't
//hidden behind the detail card
export const FIT_PADDING = { top: 200, bottom: 50, left: 60, right: 60 };
export const FIT_MAX_ZOOM = 6;
export const FIT_DURATION_MS = 800;

//how many points great circle lines and distance rings are drawn with. More is
//smoother but slower
export const GREAT_CIRCLE_POINTS = 64;
export const RING_POINTS = 128;

//line widths in pixels. Dashes are [dash, gap] in multiples of the line width,
//as MapLibre uses (MapLineKey draws the key from these too)
export const CONNECTION_LINE_WIDTH = 2;
export const CONNECTION_LINE_DASHES = [2, 2];
export const CALLING_LINE_WIDTH = 2;
export const CALLING_LINE_DASHES = [1, 3];
export const WORKING_LINE_WIDTH = 3;
export const DISTANCE_RING_WIDTH = 1.5;
export const DISTANCE_RING_DASHES = [2, 2];
export const FURTHEST_RING_WIDTH = 3;
