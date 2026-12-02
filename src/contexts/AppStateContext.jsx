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

import { createContext, useContext, useMemo } from "react";
import {
    SHOW_CQ_DEFAULT,
    SHOW_QSO_DEFAULT,
    SHOW_FILTERS_DEFAULT,
    SHOW_FILTERS_PHONE_DEFAULT,
    SHOW_RX_DEFAULT,
    SHOW_PODS_DEFAULT,
    SHOW_SPOTS_DEFAULT,
    SHOW_SPOT_DETAIL_DEFAULT,
    SHOW_TX_DEFAULT,
} from "@/consts/appState";
import { usePersisted } from "@/hooks/usePersisted";
import { Breakpoint } from "@/enums/Breakpoint";
import { useBreakpoint } from "@/hooks/useBreakpoint";

//how the UI was left: what is open and shown. Things the user sets on purpose
//are in SettingsContext
const AppStateContext = createContext(null);

export function AppStateProvider({ children }) {
    //filters are remembered separately on phones, where they start closed
    const isPhone = useBreakpoint() === Breakpoint.COMPACT;

    const [showFiltersLarge, setShowFiltersLarge] = usePersisted(
        "showFilters",
        SHOW_FILTERS_DEFAULT,
    );

    const [showFiltersPhone, setShowFiltersPhone] = usePersisted(
        "showFiltersPhone",
        SHOW_FILTERS_PHONE_DEFAULT,
    );

    const showFilters = isPhone ? showFiltersPhone : showFiltersLarge;
    const setShowFilters = isPhone ? setShowFiltersPhone : setShowFiltersLarge;

    //spots table open, or collapsed to a tab
    const [showSpots, setShowSpots] = usePersisted(
        "showSpots",
        SHOW_SPOTS_DEFAULT,
    );

    //pods above the map open, or collapsed to a bar
    const [showPods, setShowPods] = usePersisted("showPods", SHOW_PODS_DEFAULT);

    //spot detail card on the map, expanded or collapsed
    const [showSpotDetail, setShowSpotDetail] = usePersisted(
        "showSpotDetail",
        SHOW_SPOT_DETAIL_DEFAULT,
    );

    //which markers are on the map
    const [showTx, setShowTx] = usePersisted("showTx", SHOW_TX_DEFAULT);

    const [showRx, setShowRx] = usePersisted("showRx", SHOW_RX_DEFAULT);

    const [showCQ, setShowCQ] = usePersisted("showCQ", SHOW_CQ_DEFAULT);

    const [showQso, setShowQso] = usePersisted("showQso", SHOW_QSO_DEFAULT);

    const appState = useMemo(
        () => ({
            showFilters,
            showSpots,
            showPods,
            showSpotDetail,
            showTx,
            showRx,
            showCQ,
            showQso,
        }),
        [
            showFilters,
            showSpots,
            showPods,
            showSpotDetail,
            showTx,
            showRx,
            showCQ,
            showQso,
        ],
    );

    const value = useMemo(
        () => ({
            appState,
            setShowFilters,
            setShowSpots,
            setShowPods,
            setShowSpotDetail,
            setShowTx,
            setShowRx,
            setShowCQ,
            setShowQso,
        }),
        [
            appState,
            setShowFilters,
            setShowSpots,
            setShowPods,
            setShowSpotDetail,
            setShowTx,
            setShowRx,
            setShowCQ,
            setShowQso,
        ],
    );

    return (
        <AppStateContext.Provider value={value}>
            {children}
        </AppStateContext.Provider>
    );
}

export function useAppState() {
    return useContext(AppStateContext);
}
