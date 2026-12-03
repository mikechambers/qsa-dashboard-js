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

import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
} from "react";
import {
    NO_SELECTION,
    getQsoId,
    getTxSpotCall,
    hoverSelection,
    pinSelection,
    txSpotKey,
    unpinSelection,
} from "@/utils/selection";
import { useSpotData } from "./SpotDataContext";
import { useTypeFilter } from "@/hooks/useTypeFilter";

const SelectedSpotContext = createContext(null);

//the one selected spot or station (see utils/selection). Only the key is kept
//here: station details change with every RX spot, so what needs them looks them
//up itself, rather than rerendering everything that uses this
export function SelectedSpotProvider({ children }) {
    const [selection, setSelection] = useState(NO_SELECTION);

    //bumped when something is explicitly chosen (a table click), so the map can
    //fit the path to it
    const [focusRequest, setFocusRequest] = useState(null);

    const { filteredTxSpots } = useSpotData();

    //kept by receiver and band, so it stays selected when a newer report
    //from the same receiver replaces it
    const isTx = getTxSpotCall(selection.key) !== undefined;
    const selectedSpot = isTx
        ? filteredTxSpots.find(
              (s) => txSpotKey(s.receiverCall, s.band) === selection.key,
          )
        : undefined;

    //the same for a QSO: hidden by a filter or the type filter, or deleted.
    //Kept as a set, as there can be thousands
    const { shownQsos } = useTypeFilter();
    const shownQsoIds = useMemo(
        () => new Set(shownQsos.map((qso) => qso.id)),
        [shownQsos],
    );
    const qsoId = getQsoId(selection.key);
    const qsoGone = qsoId !== undefined && !shownQsoIds.has(qsoId);

    //forget a selected spot or QSO once a filter hides it (or it is cleared),
    //so it doesn't come back selected when the filter is changed or reset
    if ((isTx && !selectedSpot) || qsoGone) {
        setSelection(NO_SELECTION);
    }

    //preview what the mouse is over, unless something is pinned
    const hover = useCallback(
        (key) => setSelection((prev) => hoverSelection(prev, key)),
        [],
    );

    //with no key, clears the selection
    const pin = useCallback((key) => setSelection(pinSelection(key)), []);

    const unpin = useCallback(() => setSelection(unpinSelection), []);

    //pin and show it on the map. coordinates is optional
    const focus = useCallback(
        (key, coordinates) => {
            pin(key);
            setFocusRequest((r) => ({ coordinates, n: (r?.n ?? 0) + 1 }));
        },
        [pin],
    );

    const value = useMemo(
        () => ({
            selectedKey: selection.key,
            pinned: selection.pinned,
            selectedSpot,
            hover,
            pin,
            unpin,
            focus,
            focusRequest,
        }),
        [selection, selectedSpot, hover, pin, unpin, focus, focusRequest],
    );

    return (
        <SelectedSpotContext.Provider value={value}>
            {children}
        </SelectedSpotContext.Provider>
    );
}

export function useSelectedSpot() {
    return useContext(SelectedSpotContext);
}
