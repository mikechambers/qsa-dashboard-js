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

import { useCallback, useLayoutEffect, useRef } from "react";
import { useSettings } from "@/contexts/SettingsContext";
import { useSpotData } from "@/contexts/SpotDataContext";
import { useSelectedSpot } from "@/contexts/SelectedSpotContext";
import { useTypeFilter } from "@/hooks/useTypeFilter";
import { useFilteredRxSpotStatuses } from "@/hooks/useFilteredRxSpotStatuses";
import { getTableRows } from "@/utils/tableRows";
import { getShareCaption } from "@/utils/shareCaption";

//returns a function that makes the caption for a picture of the map, from
//what is shown at that moment: the selected spot, or everything on the map
//(which follows the filters). The work is only done when a picture is taken
export function useShareCaption(grid) {
    const { settings } = useSettings();
    const { activeCallsign } = useSpotData();
    const { selectedKey } = useSelectedSpot();
    const { shownTxSpots, shownQsos, show } = useTypeFilter();
    const rxSpotStatuses = useFilteredRxSpotStatuses();

    //the latest of everything, read when a picture is taken
    const latest = useRef();
    useLayoutEffect(() => {
        latest.current = {
            settings,
            activeCallsign,
            selectedKey,
            shownTxSpots,
            shownQsos,
            show,
            rxSpotStatuses,
            grid,
        };
    });

    return useCallback(() => {
        const l = latest.current;
        const rows = getTableRows(
            l.shownTxSpots,
            l.rxSpotStatuses,
            l.show,
            l.shownQsos,
        );

        return getShareCaption({
            row: rows.find((r) => r.key === l.selectedKey),
            rows,
            myCall: l.activeCallsign,
            grid: l.grid,
            unitType: l.settings.unitType,
            timeMode: l.settings.timeMode,
        });
    }, []);
}
