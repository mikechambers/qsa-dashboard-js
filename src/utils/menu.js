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

import { ABOUT_PATH, DASHBOARD_PATH, SETTINGS_PATH } from "@/consts/config";
import { DisplayMode } from "@/enums/DisplayMode";
import { MenuAction } from "@/enums/MenuAction";
import { SpotType } from "@/enums/SpotType";

//where each native menu item goes. The ids come from src-tauri/src/menu.rs
export const MENU_PATHS = {
    dashboard: DASHBOARD_PATH,
    settings: SETTINGS_PATH,
    about: ABOUT_PATH,
};

//what each native menu item that does something asks for. The ids come from
//src-tauri/src/menu.rs
export const MENU_ACTIONS = {
    reset_session: MenuAction.RESET_SESSION,
    delete_qsos: MenuAction.DELETE_QSOS,
    share_map_image: MenuAction.SHARE_MAP_IMAGE,
    copy_map_image: MenuAction.COPY_MAP_IMAGE,
    save_map_image: MenuAction.SAVE_MAP_IMAGE,
    center_home: MenuAction.CENTER_HOME,
    show_summary: MenuAction.TOGGLE_SUMMARY,
    grey_line: MenuAction.TOGGLE_GREY_LINE,
    grid_overlay: MenuAction.TOGGLE_GRID_OVERLAY,
    distance_rings: MenuAction.TOGGLE_DISTANCE_RINGS,
    cq_alert: MenuAction.TOGGLE_CQ_ALERT,
    dark_mode: MenuAction.TOGGLE_DARK_MODE,
    show_tx: MenuAction.TOGGLE_TX,
    show_rx: MenuAction.TOGGLE_RX,
    show_cq: MenuAction.TOGGLE_CQ,
    show_qsos: MenuAction.TOGGLE_QSOS,
};

//the spot type each marker item turns on and off
export const MENU_SPOT_TYPES = {
    [MenuAction.TOGGLE_TX]: SpotType.TX,
    [MenuAction.TOGGLE_RX]: SpotType.RX,
    [MenuAction.TOGGLE_CQ]: SpotType.CQ,
    [MenuAction.TOGGLE_QSOS]: SpotType.QSO,
};

//which menu items are enabled, and which on / off items are checked. Sent to
//set_menu_state in src-tauri/src/menu.rs, so the names must match MenuState
//there.
//
//The current screen is disabled, and as in the nav bar, so is the dashboard on
//the settings screen until there is a callsign. Import and Reset Session need
//a callsign, Delete QSO History needs QSOs, and the Map menu's items need the
//map (canCapture). New CQ Alert needs CQs and a log (cqAlertAvailable, see
//useCqAlertAvailable). The marker items follow the map's buttons: shown is
//{ [SpotType]: boolean }, and a type not in types (CQ without WSJT-X) is
//disabled
export const getMenuState = ({
    pathname,
    callsign,
    qsoCount,
    canCapture,
    cqAlertAvailable = false,
    settings,
    showSummary,
    shown = {},
    types = [],
}) => {
    const on = (path) => pathname.startsWith(path);
    const toggle = (checked, enabled = true) => ({
        checked: Boolean(checked),
        enabled,
    });

    const marker = (type) => toggle(shown[type], types.includes(type));

    return {
        dashboard: !on(DASHBOARD_PATH) && !(on(SETTINGS_PATH) && !callsign),
        settings: !on(SETTINGS_PATH),
        about: !on(ABOUT_PATH),
        importAdif: Boolean(callsign),
        resetSession: Boolean(callsign),
        deleteQsos: qsoCount > 0,
        shareMapImage: Boolean(canCapture),
        copyMapImage: Boolean(canCapture),
        saveMapImage: Boolean(canCapture),
        centerHome: Boolean(canCapture),
        showSummary: toggle(showSummary),
        greyLine: toggle(settings.showGreyline),
        gridOverlay: toggle(settings.showGridOverlay),
        distanceRings: toggle(settings.showDistanceOverlay),
        cqAlert: toggle(settings.cqAlert, cqAlertAvailable),
        darkMode: toggle(settings.displayMode === DisplayMode.DARK),
        showTx: marker(SpotType.TX),
        showRx: marker(SpotType.RX),
        showCq: marker(SpotType.CQ),
        showQsos: marker(SpotType.QSO),
    };
};
