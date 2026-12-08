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

import { useEffect, useRef } from "react";
import { useAppState } from "@/contexts/AppStateContext";
import { useMapCapture } from "@/contexts/MapCaptureContext";
import { useSettings } from "@/contexts/SettingsContext";
import { DesktopEvent } from "@/enums/DesktopEvent";
import { DisplayMode } from "@/enums/DisplayMode";
import { MenuAction } from "@/enums/MenuAction";
import { useDeleteData } from "@/hooks/useDeleteData";
import { useMapShare } from "@/hooks/useMapShare";
import { useShownTypes } from "@/hooks/useTypeFilter";
import { listenToDesktopEvent } from "@/utils/platform";
import { MENU_ACTIONS, MENU_SPOT_TYPES } from "@/utils/menu";

//does what the desktop menu's action items ask, like resetting the session or
//turning the grey line on. Shows nothing itself. Must be inside ModalsProvider
//and NotificationProvider
export const MenuActions = () => {
    const { confirmResetSession, confirmDeleteQsos } = useDeleteData();
    const {
        settings,
        setShowGreyline,
        setShowGridOverlay,
        setShowDistanceOverlay,
        setDisplayMode,
        setCqAlert,
    } = useSettings();
    const { appState, setShowPods } = useAppState();
    const { shareMap, copyMap, saveMap } = useMapShare();
    const { centerOnHome } = useMapCapture();
    const { show, setTypeShown } = useShownTypes();

    //what each action does, kept in a ref so we only listen once and still
    //flip the current values
    const actionsRef = useRef({});
    useEffect(() => {
        //each marker item flips its type, like the map's buttons
        const markerToggles = Object.fromEntries(
            Object.entries(MENU_SPOT_TYPES).map(([action, type]) => [
                action,
                () => setTypeShown(type, !show[type]),
            ]),
        );

        actionsRef.current = {
            ...markerToggles,
            [MenuAction.CENTER_HOME]: centerOnHome,
            [MenuAction.RESET_SESSION]: confirmResetSession,
            [MenuAction.DELETE_QSOS]: confirmDeleteQsos,
            //no position, so the mac share sheet opens in the middle
            [MenuAction.SHARE_MAP_IMAGE]: () => shareMap(),
            [MenuAction.COPY_MAP_IMAGE]: () => copyMap(),
            [MenuAction.SAVE_MAP_IMAGE]: () => saveMap(),
            [MenuAction.TOGGLE_SUMMARY]: () => setShowPods(!appState.showPods),
            [MenuAction.TOGGLE_GREY_LINE]: () =>
                setShowGreyline(!settings.showGreyline),
            [MenuAction.TOGGLE_GRID_OVERLAY]: () =>
                setShowGridOverlay(!settings.showGridOverlay),
            [MenuAction.TOGGLE_DISTANCE_RINGS]: () =>
                setShowDistanceOverlay(!settings.showDistanceOverlay),
            //a menu pick may not count as a click for unlocking sound. The
            //first click in the app does (see CqAlertLayer)
            [MenuAction.TOGGLE_CQ_ALERT]: () => setCqAlert(!settings.cqAlert),
            [MenuAction.TOGGLE_DARK_MODE]: () =>
                setDisplayMode(
                    settings.displayMode === DisplayMode.DARK
                        ? DisplayMode.LIGHT
                        : DisplayMode.DARK,
                ),
        };
    });

    useEffect(
        () =>
            listenToDesktopEvent(DesktopEvent.MENU_ACTION, (id) => {
                actionsRef.current[MENU_ACTIONS[id]]?.();
            }),
        [],
    );

    return null;
};
