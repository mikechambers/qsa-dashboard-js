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
import { useLocation, useNavigate } from "react-router";
import { invoke } from "@tauri-apps/api/core";

import { useAppState } from "@/contexts/AppStateContext";
import { useQsos } from "@/contexts/QsoContext";
import { useMapCapture } from "@/contexts/MapCaptureContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useShownTypes, useSpotTypes } from "@/hooks/useTypeFilter";
import { useCqAlertAvailable } from "@/hooks/useCqAlert";
import { Platform } from "@/enums/Platform";
import { getMenuState, MENU_PATHS } from "@/utils/menu";
import { listenToDesktopEvent, PLATFORM } from "@/utils/platform";
import { DesktopEvent } from "@/enums/DesktopEvent";

//open popups that use Esc themselves, so it shouldn't also leave full screen
const ESC_OWNERS = '[role="dialog"], [role="listbox"], [role="menu"]';

//connects the desktop app's native menu to the screens. Does nothing on the web
export const useDesktopMenu = () => {
    const { pathname } = useLocation();
    const { settings } = useSettings();
    const { appState } = useAppState();
    const { qsos } = useQsos();
    const { canCapture } = useMapCapture();
    const { show } = useShownTypes();
    const types = useSpotTypes();
    const cqAlertAvailable = useCqAlertAvailable();

    //navigate changes with the location, and we only want to listen once
    const navigate = useNavigate();
    const navigateRef = useRef(navigate);
    useEffect(() => {
        navigateRef.current = navigate;
    }, [navigate]);

    useEffect(() => {
        return listenToDesktopEvent(DesktopEvent.MENU_NAVIGATE, (id) => {
            const path = MENU_PATHS[id];
            if (path) navigateRef.current(path);
        });
    }, []);

    //Esc leaves full screen on windows and linux. Rust ignores it on mac
    useEffect(() => {
        if (PLATFORM !== Platform.DESKTOP) return;

        const onKeyDown = (e) => {
            if (e.key !== "Escape" || e.defaultPrevented) return;
            if (document.querySelector(ESC_OWNERS)) return;

            invoke("exit_fullscreen").catch((error) =>
                console.error("Could not leave full screen", error),
            );
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);

    const state = getMenuState({
        pathname,
        callsign: settings.callsign,
        qsoCount: qsos.length,
        canCapture,
        cqAlertAvailable,
        shown: show,
        types,
        settings,
        showSummary: appState.showPods,
    });

    //a new object every render, so compare by value to only send changes
    const stateKey = JSON.stringify(state);

    useEffect(() => {
        if (PLATFORM !== Platform.DESKTOP) return;

        invoke("set_menu_state", { state: JSON.parse(stateKey) }).catch(
            (error) => console.error("Could not update menu", error),
        );
    }, [stateKey]);
};
