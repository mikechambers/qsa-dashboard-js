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

export const SETTINGS_PATH = "/settings";
export const ABOUT_PATH = "/about";
export const DASHBOARD_PATH = "/dashboard";
export const MIN_SNR = -30;

//whether we add a random offset to spot location to prevent
//stacking
export const ADD_SPOT_JITTER = true;

//how often we push updated spots to ui
export const SPOT_BATCH_INTERVAL_MS = 2000;

export const TX_LIMIT = 3000;

//how many RX stations are kept, one for each station and band
//todo: combine with TX_LIMIT?
export const RX_LIMIT = 3000;

//todo: is this still needed
//how many WSJT-X RX spots are kept in the log (see rxSpotLog)
export const RX_SPOT_LOG_LIMIT = 500;

//after this a CQ is shown as RX, and a station no longer as calling you
export const CQ_EXPIRY_MS = 75_000;

//how often to check what has expired or aged out
export const RX_STATUS_REFRESH_MS = 5000;
export const AGE_FILTER_REFRESH_MS = 5000;
//how often the shared clock ticks, which keeps the ages in the table current
export const SECOND_TICK_MS = 1000;
//how often the times in the band tiles are redrawn
export const BANDS_REFRESH_MS = 15_000;
//how often the grey line is redrawn, so it stays in the right place
export const TWILIGHT_REFRESH_MS = 60_000;
//WSJT-X spots arrive in bursts, so they are added in batches this often
export const WSJTX_BATCH_MS = 500;
//WSJT-X is gone after this long without a message. It sends a heartbeat every
//15 seconds, so this allows for a couple to go missing
export const WSJTX_TIMEOUT_MS = 40_000;
//the choices of the age filter, besides all
export const AGE_FILTER_MINUTES = [5, 15, 30, 60];

export const STATUS_ICON_SIZE = 22;

//most bands listed in the collapsed summary bar. The rest are counted in "+N"
export const SUMMARY_BAR_MAX_BANDS = 4;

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

//prefix for everything saved in localStorage
export const STORAGE_NAMESPACE = "qsa.setting";
