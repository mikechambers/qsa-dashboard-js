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

import { Divider, Tooltip } from "@mantine/core";
import { useSettings } from "@/contexts/SettingsContext";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { useQsos } from "@/contexts/QsoContext";
import { useSelectedSpot } from "@/contexts/SelectedSpotContext";
import { SpotType } from "@/enums/SpotType";
import { useShownTypes } from "@/hooks/useTypeFilter";
import { qsoKey } from "@/utils/selection";
import { useTick } from "@/hooks/useTick";
import { timeAgo } from "@/utils/date";
import { GRID_TYPE_INFO } from "@/enums/GridType";
import { PodBase } from "./PodBase";

const TOOLTIP =
    "Contacts logged in WSJT-X this session. Click to select the last one";

//"2 new grids", "1 new CQ zone", "no new ITU zones"
const newRegionsText = (count, type) => {
    const region = GRID_TYPE_INFO[type].region;
    if (count === 0) return `no new ${region}s`;
    return `${count} new ${region}${count === 1 ? "" : "s"}`;
};

//how many contacts have been logged in WSJT-X this session. Desktop
//only, while WSJT-X and its Log contacts setting are on. Clicking it selects
//the last one. With the grid overlay on, the subvalue is how many squares or
//zones (whichever the overlay shows) were first worked this session, on any
//band and ignoring the filters. divider adds a line after it, so whoever
//shows it doesn't have to repeat when it shows
export const SessionQsoPod = ({ compact, divider }) => {
    const { settings } = useSettings();
    const { available } = useWsjtx();
    const { sessionQsos, newRegions } = useQsos();
    const { focus } = useSelectedSpot();
    const { show, setTypeShown } = useShownTypes();
    //keeps "2m ago" up to date
    useTick();

    if (!available || !settings.wsjtxLogQsos) return null;

    const last = sessionQsos[0];

    //QSOs have to be shown for it to be selected. Other filters can still
    //hide it
    const onClick = last
        ? () => {
              if (!show[SpotType.QSO]) setTypeShown(SpotType.QSO, true);
              focus(qsoKey(last.id), last.senderLocation?.coordinates);
          }
        : undefined;
    let subvalue = last
        ? `last ${last.senderCall} ${timeAgo(last.date)}`
        : "this session";
    let compactSubvalue = "this session";

    //null with the grid off, or zones still loading
    if (newRegions) {
        subvalue = newRegionsText(newRegions.count, newRegions.type);
        compactSubvalue = subvalue;
    }

    return (
        <>
            <Tooltip label={TOOLTIP} withArrow>
                <span>
                    <PodBase
                        label="QSOs"
                        value={sessionQsos.length}
                        subvalue={subvalue}
                        compactSubvalue={compactSubvalue}
                        onClick={onClick}
                        compact={compact}
                    />
                </span>
            </Tooltip>
            {divider && <Divider orientation="vertical" />}
        </>
    );
};
