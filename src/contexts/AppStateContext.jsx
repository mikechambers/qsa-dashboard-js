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

import { createContext, useContext } from "react";
import { useLocalStorage } from "@mantine/hooks";
import {
    SHOW_CQ_DEFAULT,
    SHOW_FILTERS_DEFAULT,
    SHOW_FILTERS_PHONE_DEFAULT,
    SHOW_RX_DEFAULT,
    SHOW_PODS_DEFAULT,
    SHOW_SPOTS_DEFAULT,
    SHOW_SPOT_DETAIL_DEFAULT,
    SHOW_TX_DEFAULT,
} from "@/consts/appState";
import { getStorageKey } from "@/utils/storage";
import { Breakpoint } from "@/enums/Breakpoint";
import { useBreakpoint } from "@/hooks/useBreakpoint";

//how the UI was left: what is open and shown. Things the user sets on purpose
//are in SettingsContext
const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
    //filters are remembered separately on phones, where they start closed
    const isPhone = useBreakpoint() === Breakpoint.COMPACT;

    const [showFiltersLarge, setShowFiltersLarge] = useLocalStorage({
        key: getStorageKey("showFilters"),
        defaultValue: SHOW_FILTERS_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [showFiltersPhone, setShowFiltersPhone] = useLocalStorage({
        key: getStorageKey("showFiltersPhone"),
        defaultValue: SHOW_FILTERS_PHONE_DEFAULT,
        getInitialValueInEffect: false,
    });

    const showFilters = isPhone ? showFiltersPhone : showFiltersLarge;
    const setShowFilters = isPhone ? setShowFiltersPhone : setShowFiltersLarge;

    //spots table open, or collapsed to a tab
    const [showSpots, setShowSpots] = useLocalStorage({
        key: getStorageKey("showSpots"),
        defaultValue: SHOW_SPOTS_DEFAULT,
        getInitialValueInEffect: false,
    });

    //pods above the map open, or collapsed to a bar
    const [showPods, setShowPods] = useLocalStorage({
        key: getStorageKey("showPods"),
        defaultValue: SHOW_PODS_DEFAULT,
        getInitialValueInEffect: false,
    });

    //spot detail card on the map, expanded or collapsed
    const [showSpotDetail, setShowSpotDetail] = useLocalStorage({
        key: getStorageKey("showSpotDetail"),
        defaultValue: SHOW_SPOT_DETAIL_DEFAULT,
        getInitialValueInEffect: false,
    });

    //which markers are on the map
    const [showTx, setShowTx] = useLocalStorage({
        key: getStorageKey("showTx"),
        defaultValue: SHOW_TX_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [showRx, setShowRx] = useLocalStorage({
        key: getStorageKey("showRx"),
        defaultValue: SHOW_RX_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [showCQ, setShowCQ] = useLocalStorage({
        key: getStorageKey("showCQ"),
        defaultValue: SHOW_CQ_DEFAULT,
        getInitialValueInEffect: false,
    });

    const appState = {
        showFilters,
        showSpots,
        showPods,
        showSpotDetail,
        showTx,
        showRx,
        showCQ,
    };

    return (
        <AppStateContext.Provider
            value={{
                appState,
                setShowFilters,
                setShowSpots,
                setShowPods,
                setShowSpotDetail,
                setShowTx,
                setShowRx,
                setShowCQ,
            }}
        >
            {children}
        </AppStateContext.Provider>
    );
}

export function useAppState() {
    return useContext(AppStateContext);
}
