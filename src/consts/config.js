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

import { UnitType } from "@/enums/UnitType";

//----------------------------------------------------------------------------
// Routes
//----------------------------------------------------------------------------

export const SETTINGS_PATH = "/settings";
export const ABOUT_PATH = "/about";
export const DASHBOARD_PATH = "/dashboard";

//----------------------------------------------------------------------------
// Storage
//----------------------------------------------------------------------------

//prefix for everything saved in localStorage
export const STORAGE_NAMESPACE = "qsa.setting";

//the IndexedDB database the QSOs are saved in
export const QSO_DB_NAME = "qsa";

//----------------------------------------------------------------------------
// PSK Reporter
//----------------------------------------------------------------------------

//PSK Reporter's live feed. Each connection gets a random id after the prefix
export const PSK_REPORTER_MQTT_URL = "wss://mqtt.pskreporter.info:1886";
export const MQTT_CLIENT_ID_PREFIX = "qsa-dashboard-w6msh-";

//----------------------------------------------------------------------------
// Spots
//----------------------------------------------------------------------------

export const MIN_SNR = -30;

//largest signal report, plus or minus, read from a log as dB. Anything
//bigger is taken to be an RST (like 599), not dB
export const MAX_REPORT_DB = 50;

//whether we add a random offset to spot location to prevent
//stacking
export const ADD_SPOT_JITTER = true;
//how far a spot can be moved, as a share of the most that keeps it inside its
//grid square (1 = anywhere in the square)
export const JITTER_SPREAD = 1.0;

//how many TX spots are kept, the latest for each receiver and band
export const TX_LIMIT = 3000;

//how many RX stations are kept, one for each station and band
//todo: combine with TX_LIMIT?
export const RX_LIMIT = 3000;

//todo: is this still needed
//how many WSJT-X RX spots are kept in the log (see rxSpotLog)
export const RX_SPOT_LOG_LIMIT = 500;

//after this a CQ is shown as RX, and a station no longer as calling you
export const CQ_EXPIRY_MS = 75_000;

//after the new CQ alert sounds for a callsign, it stays quiet for that
//callsign this long, whatever grid it sends
export const CQ_ALERT_COOLDOWN_MS = 10 * 60_000;

//----------------------------------------------------------------------------
// WSJT-X
//----------------------------------------------------------------------------

//WSJT-X is gone after this long without a message. It sends a heartbeat every
//15 seconds, so this allows for a couple to go missing
export const WSJTX_TIMEOUT_MS = 40_000;
//how long to give WSJT-X to react to a reply
export const REPLY_WAIT_MS = 4_000;

//----------------------------------------------------------------------------
// Map
//----------------------------------------------------------------------------

//the map is taken to have failed if it hasn't loaded after this long
export const MAP_LOAD_TIMEOUT_MS = 20_000;

//----------------------------------------------------------------------------
// Sharing
//----------------------------------------------------------------------------

//a shared map picture is this many pixels for each pixel on screen, so it
//stays sharp on any display
export const SHARE_IMAGE_SCALE = 2;
//longest a picture waits for the map to finish drawing (a tile that can't load
//would otherwise hold it up forever). It is taken as is after this
export const SHARE_WAIT_TIMEOUT_MS = 3000;
//the app's address, shown on shared map pictures (without the https://)
export const APP_URL = "https://w6msh.mikechambers.com";
//most "Logged" notifications (with their Share button) open at once. Older
//ones close as new contacts are logged
export const QSO_NOTIFICATION_LIMIT = 3;

//----------------------------------------------------------------------------
// Update intervals: how often things repeat
//----------------------------------------------------------------------------

//how often we push updated spots to ui
export const SPOT_BATCH_INTERVAL_MS = 2000;
//WSJT-X spots arrive in bursts, so they are added in batches this often
export const WSJTX_BATCH_INTERVAL_MS = 500;
//how often the shared clock ticks, which keeps the ages in the table current
export const TICK_INTERVAL_MS = 1000;
//how often to check what has expired or aged out
export const RX_STATUS_REFRESH_INTERVAL_MS = 5000;
export const AGE_FILTER_REFRESH_INTERVAL_MS = 5000;
//how often the times in the band tiles are redrawn
export const BANDS_REFRESH_INTERVAL_MS = 15_000;
//how often the grey line is redrawn, so it stays in the right place
export const TWILIGHT_REFRESH_INTERVAL_MS = 60_000;

//----------------------------------------------------------------------------
// Filters
//----------------------------------------------------------------------------

//the choices of the age filter, besides all
export const AGE_FILTER_MINUTES = [5, 15, 30, 60];

//filter sliders. SNR in dB, distance in the units being shown
export const FILTER_SNR_MARKS = [MIN_SNR, -20, -10, 0, 10];
export const FILTER_DISTANCE_MARKS = {
    [UnitType.METRIC]: [0, 5000, 10000, 15000, 20000],
    [UnitType.IMPERIAL]: [0, 3000, 6000, 9000, 12000],
};
export const FILTER_DISTANCE_STEP = 100;

//----------------------------------------------------------------------------
// Dashboard layout
//----------------------------------------------------------------------------

export const STATUS_ICON_SIZE = 22;

//most bands listed in the collapsed summary bar. The rest are counted in "+N"
export const SUMMARY_BAR_MAX_BANDS = 4;

//the band tiles and each chart fit in a pod this wide
export const POD_WIDTH = 350;
//band tiles. Wide enough for "stations" after the count, so they don't resize
//as the type filter changes
export const BAND_TILE_WIDTH = 106;
export const BAND_TILE_HEIGHT = 72;
export const BAND_TILE_GAP = 6;
//the charts: their height, and how many minutes back they go
export const CHART_HEIGHT = 54;
export const CHART_MINUTES = 30;

//----------------------------------------------------------------------------
// Colors
//----------------------------------------------------------------------------

//distance rings on the map, for each DisplayMode
export const MAP_DISTANCE_RING_PALETTE = {
    LIGHT: {
        ring: "#495057",
        ringOpacity: 0.5,
        furthestTx: "#1fa393",
        furthestTxOpacity: 0.6,
        furthestRx: "#2b7fd4",
        furthestRxOpacity: 0.6,
        label: "#495057",
    },
    DARK: {
        ring: "#adb5bd",
        ringOpacity: 0.5,
        furthestTx: "#45c4ae",
        furthestTxOpacity: 0.5,
        furthestRx: "#5aa7ee",
        furthestRxOpacity: 0.5,
        label: "#f1f3f5",
    },
};
