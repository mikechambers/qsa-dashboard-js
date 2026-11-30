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

import { Tooltip } from "@mantine/core";
import { useSelectedSpot } from "@/contexts/SelectedSpotContext";
import { useSettings } from "@/contexts/SettingsContext";
import { MAP_DISTANCE_RING_PALETTE } from "@/consts/config";
import { PodBase } from "@/screens/dashboard/pods/PodBase";
import { convertAndFormatDistance } from "@/utils/view";

//row is from getTableRows: a TX spot, or an RX / CQ station
//ring is which of the map's distance rings this pod goes with, if any, to
//show its color. tooltip says what the pod is
export const SpotPod = ({ row, title, ring, compact, tooltip }) => {
    const { pin } = useSelectedSpot();
    const { settings } = useSettings();

    const { d, unit } =
        row?.distance !== undefined
            ? convertAndFormatDistance(row.distance, settings.unitType)
            : {};

    const subvalue = row?.call
        ? [
              row.call,
              row.countryCode?.toUpperCase(),
              row.snr !== undefined && `${row.snr} dB`,
          ]
              .filter(Boolean)
              .join(" · ")
        : "";

    //a row without a key (such as a station not on the map) has nothing to select
    const onSpotClick = row?.key ? () => pin(row.key) : undefined;

    //compact leaves most of the subvalue out, so it goes in the tooltip
    const label =
        tooltip && compact && subvalue ? `${tooltip}: ${subvalue}` : tooltip;

    return (
        <Tooltip label={label} disabled={!label} withArrow>
            <span>
                <PodBase
                    label={title}
                    value={d}
                    unit={unit}
                    onClick={onSpotClick}
                    swatchColor={
                        ring &&
                        MAP_DISTANCE_RING_PALETTE[settings.displayMode][ring]
                    }
                    subvalue={subvalue}
                    compact={compact}
                    compactSubvalue={row?.call}
                />
            </span>
        </Tooltip>
    );
};
