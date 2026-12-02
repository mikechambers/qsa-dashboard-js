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
//QSO markers
export const QSO_LAYER = "QSO_LAYER";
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
//grid squares with a QSO in them
export const QSO_GRID_LAYER = "QSO_GRID_LAYER";
export const QSO_GRID_EDGE_LAYER = "QSO_GRID_EDGE_LAYER";
//Maidenhead grid overlay
export const GRID_LINE_LAYER = "GRID_LINE_LAYER";
export const GRID_LABEL_LAYER = "GRID_LABEL_LAYER";

//CQ or ITU zone overlay (one at a time)
export const ZONE_LINE_LAYER = "ZONE_LINE_LAYER";
export const ZONE_LABEL_LAYER = "ZONE_LABEL_LAYER";

//the order the layers are drawn in, bottom first. Layers are put in this order
//whatever order they are added in (see addOrderedLayer)
export const LAYER_ORDER = [
    //grey line
    DAY_LAYER,
    NIGHT_LAYER,
    TWILIGHT_LINES_LAYER,
    //grid squares with a QSO, under the grid lines
    QSO_GRID_LAYER,
    QSO_GRID_EDGE_LAYER,
    //Maidenhead grid
    GRID_LINE_LAYER,
    GRID_LABEL_LAYER,
    //CQ or ITU zones, in the grid overlay's place
    ZONE_LINE_LAYER,
    ZONE_LABEL_LAYER,
    //lines from home to stations calling us or being worked
    RX_SPOT_CALLING_LINE_LAYER,
    RX_SPOT_WORKING_LINE_LAYER,
    //distance rings and their labels
    DISTANCE_RANGE_LAYER,
    FURTHEST_RANGE_LAYER,
    DISTANCE_LABEL_LAYER,
    RX_RANGE_LAYER,
    RX_LABEL_LAYER,
    //QSOs, under the live spots
    QSO_LAYER,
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
    [SpotType.QSO]: "#0c8599",
};
export const DISTANCE_LABEL_SIZE = 12;
//the font has to exist in the map style. The offline fonts have no Bold
export const DISTANCE_LABEL_FONT =
    PLATFORM === Platform.DESKTOP ? "Noto Sans Medium" : "Noto Sans Bold";

//Maidenhead grid overlay. Zoomed out further than GRID_SQUARE_ZOOM the 4
//character squares are too small to see, so it shows 2 character fields.
//From GRID_SUBSQUARE_ZOOM in it shows 6 character subsquares
export const GRID_SQUARE_ZOOM = 4;
export const GRID_SUBSQUARE_ZOOM = 9;
//the zoom where labels start showing, for each grid length (the key is how many
//characters: 2 = fields, 4 = squares, 6 = subsquares). Higher zoom is closer
//in. Each grid length is drawn over a range of zooms (see GRID_SQUARE_ZOOM and
//GRID_SUBSQUARE_ZOOM). Below its value here only the lines are drawn, as the
//cells are too small for labels to be anything but clutter.
//
//With { 2: 0, 4: 5.5, 6: 10 }: fields always have labels, squares get them
//from 5.5 (lines only from 4 to 5.5), subsquares from 10 (lines only from 9 to
//10). Labels can still be dropped where they would overlap, or if there would
//be more than GRID_MAX_LABELS
export const GRID_LABEL_ZOOM = { 2: 0, 4: 5.5, 6: 10 };
//most labels drawn at once. Past this only the lines are drawn
export const GRID_MAX_LABELS = 5000;
export const GRID_LABEL_SIZE = 11;
export const ZONE_LABEL_SIZE = 15;
//a QSO marker with no signal report in dB (SSB and CW log RST)
export const QSO_NO_REPORT_COLOR = "#adb5bd";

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
