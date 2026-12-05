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

import { describe, expect, it } from "vitest";
import { getMenuState, MENU_ACTIONS } from "@/utils/menu";
import { DisplayMode } from "@/enums/DisplayMode";
import { MenuAction } from "@/enums/MenuAction";
import { SpotType } from "@/enums/SpotType";

const SETTINGS = {
    showGreyline: true,
    showGridOverlay: false,
    showDistanceOverlay: true,
    displayMode: DisplayMode.LIGHT,
    cqAlert: true,
};

const state = (overrides = {}) =>
    getMenuState({
        pathname: "/dashboard/W6MSH/CM87/",
        callsign: "W6MSH",
        qsoCount: 0,
        settings: SETTINGS,
        showSummary: true,
        ...overrides,
    });

describe("getMenuState", () => {
    it("disables the dashboard when on it", () => {
        const { dashboard, settings, about } = state();
        expect({ dashboard, settings, about }).toEqual({
            dashboard: false,
            settings: true,
            about: true,
        });
    });

    it("disables settings and about when on them", () => {
        expect(state({ pathname: "/settings" }).settings).toBe(false);
        expect(state({ pathname: "/about" }).about).toBe(false);
    });

    it("disables the dashboard on settings until there is a callsign", () => {
        expect(state({ pathname: "/settings", callsign: "" }).dashboard).toBe(
            false,
        );
        expect(state({ pathname: "/settings" }).dashboard).toBe(true);
        expect(state({ pathname: "/about", callsign: "" }).dashboard).toBe(
            true,
        );
    });

    it("disables import and reset session until there is a callsign", () => {
        expect(state().importAdif).toBe(true);
        expect(state().resetSession).toBe(true);
        expect(state({ callsign: "" }).importAdif).toBe(false);
        expect(state({ callsign: "" }).resetSession).toBe(false);
    });

    it("disables delete QSO history when there are no QSOs", () => {
        expect(state().deleteQsos).toBe(false);
        expect(state({ qsoCount: 3 }).deleteQsos).toBe(true);
    });

    it("disables Center on Home when there is no map", () => {
        expect(state().centerHome).toBe(false);
        expect(state({ canCapture: true }).centerHome).toBe(true);
    });

    it("checks the marker items like the map's buttons", () => {
        const s = state({
            shown: { [SpotType.TX]: true, [SpotType.RX]: false },
            types: [SpotType.TX, SpotType.RX, SpotType.QSO],
        });

        expect(s.showTx).toEqual({ checked: true, enabled: true });
        expect(s.showRx).toEqual({ checked: false, enabled: true });
        //no CQ without WSJT-X
        expect(s.showCq).toEqual({ checked: false, enabled: false });
        expect(s.showQsos).toEqual({ checked: false, enabled: true });
    });

    it("disables the map image items when there is no map", () => {
        expect(state().shareMapImage).toBe(false);
        expect(state({ canCapture: true }).shareMapImage).toBe(true);
        expect(state().copyMapImage).toBe(false);
        expect(state().saveMapImage).toBe(false);
        expect(state({ canCapture: true }).copyMapImage).toBe(true);
        expect(state({ canCapture: true }).saveMapImage).toBe(true);
    });

    it("disables New CQ Alert without CQs and a log", () => {
        expect(state().cqAlert).toEqual({ checked: true, enabled: false });
        expect(state({ cqAlertAvailable: true }).cqAlert).toEqual({
            checked: true,
            enabled: true,
        });
    });

    it("checks the on / off items from the settings", () => {
        const s = state();
        expect(s.showSummary).toEqual({ checked: true, enabled: true });
        expect(s.greyLine).toEqual({ checked: true, enabled: true });
        expect(s.gridOverlay).toEqual({ checked: false, enabled: true });
        expect(s.distanceRings).toEqual({ checked: true, enabled: true });
        expect(s.darkMode).toEqual({ checked: false, enabled: true });

        const dark = state({
            settings: { ...SETTINGS, displayMode: DisplayMode.DARK },
        });
        expect(dark.darkMode.checked).toBe(true);
    });
});

describe("MENU_ACTIONS", () => {
    it("maps the Rust item ids to actions", () => {
        expect(MENU_ACTIONS.reset_session).toBe(MenuAction.RESET_SESSION);
        expect(MENU_ACTIONS.delete_qsos).toBe(MenuAction.DELETE_QSOS);
        expect(MENU_ACTIONS.center_home).toBe(MenuAction.CENTER_HOME);
        expect(MENU_ACTIONS.show_tx).toBe(MenuAction.TOGGLE_TX);
        expect(MENU_ACTIONS.show_rx).toBe(MenuAction.TOGGLE_RX);
        expect(MENU_ACTIONS.show_cq).toBe(MenuAction.TOGGLE_CQ);
        expect(MENU_ACTIONS.show_qsos).toBe(MenuAction.TOGGLE_QSOS);
        expect(MENU_ACTIONS.share_map_image).toBe(MenuAction.SHARE_MAP_IMAGE);
        expect(MENU_ACTIONS.copy_map_image).toBe(MenuAction.COPY_MAP_IMAGE);
        expect(MENU_ACTIONS.save_map_image).toBe(MenuAction.SAVE_MAP_IMAGE);
        expect(MENU_ACTIONS.grey_line).toBe(MenuAction.TOGGLE_GREY_LINE);
        expect(MENU_ACTIONS.dark_mode).toBe(MenuAction.TOGGLE_DARK_MODE);
        expect(MENU_ACTIONS.cq_alert).toBe(MenuAction.TOGGLE_CQ_ALERT);
        expect(MENU_ACTIONS.dashboard).toBeUndefined();
    });
});
