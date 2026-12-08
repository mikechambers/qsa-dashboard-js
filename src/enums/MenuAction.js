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

//desktop menu items that do something rather than open a screen. Their item
//ids in src-tauri/src/menu.rs are mapped to these by MENU_ACTIONS in
//utils/menu.js
const MenuActions = {
    RESET_SESSION: "RESET_SESSION",
    DELETE_QSOS: "DELETE_QSOS",
    SHARE_MAP_IMAGE: "SHARE_MAP_IMAGE",
    COPY_MAP_IMAGE: "COPY_MAP_IMAGE",
    SAVE_MAP_IMAGE: "SAVE_MAP_IMAGE",
    CENTER_HOME: "CENTER_HOME",
    //the View menu's on / off items
    TOGGLE_SUMMARY: "TOGGLE_SUMMARY",
    TOGGLE_GREY_LINE: "TOGGLE_GREY_LINE",
    TOGGLE_GRID_OVERLAY: "TOGGLE_GRID_OVERLAY",
    TOGGLE_DISTANCE_RINGS: "TOGGLE_DISTANCE_RINGS",
    TOGGLE_CQ_ALERT: "TOGGLE_CQ_ALERT",
    TOGGLE_DARK_MODE: "TOGGLE_DARK_MODE",
    TOGGLE_TX: "TOGGLE_TX",
    TOGGLE_RX: "TOGGLE_RX",
    TOGGLE_CQ: "TOGGLE_CQ",
    TOGGLE_QSOS: "TOGGLE_QSOS",
};

export const MenuAction = Object.freeze({
    ...MenuActions,
});
