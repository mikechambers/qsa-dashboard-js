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
import { useQsos } from "@/contexts/QsoContext";
import { useMemo } from "react";
import { SpotType, SPOT_TYPE_LIST } from "@/enums/SpotType";

//shared, so a hidden type gives the same empty list each render and what is
//memoized on it doesn't redo its work
const NONE = [];

//the types there can be. Only WSJT-X knows who is calling CQ
export function useSpotTypes() {
    const { available } = useWsjtx();

    return available
        ? SPOT_TYPE_LIST
        : SPOT_TYPE_LIST.filter((type) => type !== SpotType.CQ);
}

//which types are turned on, as { [SpotType]: boolean }. The only place
//that knows which piece of app state belongs to which type
export function useShownTypes() {
    const { appState, setShowTx, setShowRx, setShowCQ, setShowQso } =
        useAppState();

    //the same object until a type is turned on or off, so it can be used to
    //memoize on
    const { showTx, showRx, showCQ, showQso } = appState;
    const show = useMemo(
        () => ({
            [SpotType.TX]: showTx,
            [SpotType.RX]: showRx,
            [SpotType.CQ]: showCQ,
            [SpotType.QSO]: showQso,
        }),
        [showTx, showRx, showCQ, showQso],
    );

    const setters = {
        [SpotType.TX]: setShowTx,
        [SpotType.RX]: setShowRx,
        [SpotType.CQ]: setShowCQ,
        [SpotType.QSO]: setShowQso,
    };

    const setTypeShown = (type, on) => setters[type](on);

    //set several at once. Types not in next are left as they are
    const setShow = (next) =>
        Object.entries(next).forEach(([type, on]) => setTypeShown(type, on));

    return { show, setShow, setTypeShown };
}

//the filter on type (TX, RX, CQ, QSO). It is the same app state as the map's
//toggle buttons and the table's tabs
export function useTypeFilter() {
    const { show, setShow } = useShownTypes();
    const { filteredTxSpots } = useSpotData();
    const { filteredQsos } = useQsos();
    const types = useSpotTypes();

    const all = (on) => Object.fromEntries(types.map((t) => [t, on]));

    return {
        types,
        show,
        setShow,
        isFiltered: !types.every((t) => show[t]),
        reset: () => setShow(all(true)),
        //the TX spots to list and count
        shownTxSpots: show[SpotType.TX] ? filteredTxSpots : NONE,
        //the QSOs to list, count and draw
        shownQsos: show[SpotType.QSO] ? filteredQsos : NONE,
    };
}
