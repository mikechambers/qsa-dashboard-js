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
import { GridType } from "@/enums/GridType";
import { TimeMode } from "@/enums/TimeMode";
import { UnitType } from "@/enums/UnitType";
import { ElevationValue } from "@/lib/twilight";

export const CALLSIGN_DEFAULT = "";
export const GRID_DEFAULT = "";
export const UNIT_TYPE_DEFAULT = UnitType.METRIC;
export const TIME_MODE_DEFAULT = TimeMode.UTC;
export const DISPLAY_MODE_DEFAULT = DisplayMode.LIGHT;

export const GREYLINE_ENABLED_DEFAULT = true;
export const GREYLINE_ELEVATION_VALUES_DEFAULT = [
    ElevationValue.HORIZON,
    ElevationValue.CIVIL,
    ElevationValue.NAUTICAL,
];

export const DISTANCE_OVERLAY_ENABLED_DEFAULT = true;

export const GRID_OVERLAY_ENABLED_DEFAULT = false;
export const GRID_TYPE_DEFAULT = GridType.MAIDENHEAD;
export const GRID_FILL_ENABLED_DEFAULT = true;
export const DISTANCE_RINGS_ENABLED_DEFAULT = true;
export const DISPLAY_MAX_DISTANCE_DEFAULT = true;

//desktop only: use the map files bundled with the app instead of the hosted
//map the web version uses
export const OFFLINE_MAP_ENABLED_DEFAULT = false;

export const WSJTX_ENABLED_DEFAULT = false;
export const WSJTX_ADDRESS_DEFAULT = "127.0.0.1";
export const WSJTX_PORT_DEFAULT = 2237;
//add contacts logged in WSJT-X to the QSOs
export const WSJTX_LOG_QSOS_DEFAULT = true;

//desktop only: play a sound when a CQ from a new grid is heard on the visible
//part of the map
export const CQ_ALERT_ENABLED_DEFAULT = false;

export const DEMO_MODE_ENABLED_DEFAULT = false;

//only import QSOs in modes the app knows (see Mode)
export const IMPORT_KNOWN_MODES_ONLY_DEFAULT = true;
