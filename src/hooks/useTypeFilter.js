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

import { useAppState } from "@/contexts/AppStateContext";
import { useSpotData } from "@/contexts/SpotDataContext";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { StationType, STATION_TYPE_LIST } from "@/enums/StationType";

//the types there can be. Only WSJT-X knows who is calling CQ
export function useStationTypes() {
    const { available } = useWsjtx();

    return available
        ? STATION_TYPE_LIST
        : STATION_TYPE_LIST.filter((type) => type !== StationType.CQ);
}

//which types are turned on, as { [StationType]: boolean }. The only place
//that knows which piece of app state belongs to which type
export function useShownTypes() {
    const { appState, setShowSpotMarkers, setShowHeard, setShowCQ } =
        useAppState();

    const show = {
        [StationType.SPOT]: appState.showSpotMarkers,
        [StationType.HEARD]: appState.showHeard,
        [StationType.CQ]: appState.showCQ,
    };

    const setters = {
        [StationType.SPOT]: setShowSpotMarkers,
        [StationType.HEARD]: setShowHeard,
        [StationType.CQ]: setShowCQ,
    };

    const setTypeShown = (type, on) => setters[type](on);

    //set several at once. Types not in next are left as they are
    const setShow = (next) =>
        Object.entries(next).forEach(([type, on]) => setTypeShown(type, on));

    return { show, setShow, setTypeShown };
}

//the filter on type (spot, heard, CQ). It is the same app state as the map's
//toggle buttons and the table's tabs
export function useTypeFilter() {
    const { show, setShow } = useShownTypes();
    const { filteredSeenSpots } = useSpotData();
    const types = useStationTypes();

    const all = (on) => Object.fromEntries(types.map((t) => [t, on]));

    return {
        types,
        show,
        setShow,
        isFiltered: !types.every((t) => show[t]),
        reset: () => setShow(all(true)),
        //the spots to list and count
        shownSpots: show[StationType.SPOT] ? filteredSeenSpots : [],
    };
}
