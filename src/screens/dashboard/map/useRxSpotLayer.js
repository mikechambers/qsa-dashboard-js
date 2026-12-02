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

import { useEffect } from "react";
import greatCircle from "@turf/great-circle";
import { isCqDx, SpotType } from "@/enums/SpotType";
import {
    GREAT_CIRCLE_POINTS,
    RX_SPOT_LINE_SOURCE,
    RX_SPOT_LAYER,
} from "./config";
import { getRxSpotMapCoordinates } from "./spotCoordinates";
import { getRxSpotIconId, getRxSpotSignal } from "./rxSpotIcons";
import { isNewGrid } from "@/utils/qsos";

//which is drawn on top where they overlap
const getOrder = ({ type, working, callingYou }) => {
    if (working) return 3;
    if (callingYou) return 2;
    return type === SpotType.CQ ? 1 : 0;
};

//hook that draws the RX spot statuses from getRxSpotStatuses, with lines
//from home to those calling us or being worked. workedGrids is from the log
//(see QsoContext), to mark a CQ from a new grid
export function useRxSpotLayer(
    map,
    ready,
    rxSpotStatuses,
    location,
    workedGrids,
) {
    const getIcon = ({ type, spot }) =>
        getRxSpotIconId(
            type,
            getRxSpotSignal(type, spot.snr),
            isCqDx(type, spot),
            type === SpotType.CQ &&
                isNewGrid(spot.senderLocation?.grid, workedGrids),
        );

    //only redraw when one is added, removed, moves or changes
    const key = rxSpotStatuses
        .map((rxSpotStatus) => {
            const { spot, working, callingYou } = rxSpotStatus;
            return `${spot.senderCall}:${spot.band}:${spot.senderLocation.grid}:${getIcon(rxSpotStatus)}:${working}:${callingYou}`;
        })
        .join(",");

    useEffect(() => {
        if (!map || !ready) return;

        map.getSource(RX_SPOT_LAYER)?.setData({
            type: "FeatureCollection",
            //oldest first, so the newest is on top where they share a spot
            features: rxSpotStatuses.toReversed().map((rxSpotStatus) => ({
                type: "Feature",
                geometry: {
                    type: "Point",
                    coordinates: getRxSpotMapCoordinates(rxSpotStatus.spot),
                },
                properties: {
                    call: rxSpotStatus.spot.senderCall,
                    band: rxSpotStatus.spot.band,
                    icon: getIcon(rxSpotStatus),
                    order: getOrder(rxSpotStatus),
                },
            })),
        });
    }, [map, ready, key]);

    useEffect(() => {
        if (!map || !ready) return;

        const lines = location
            ? rxSpotStatuses.filter((s) => s.working || s.callingYou)
            : [];

        map.getSource(RX_SPOT_LINE_SOURCE)?.setData({
            type: "FeatureCollection",
            features: lines.map(({ spot, working }) =>
                greatCircle(
                    location.coordinates,
                    getRxSpotMapCoordinates(spot),
                    { npoints: GREAT_CIRCLE_POINTS, properties: { working } },
                ),
            ),
        });
    }, [map, ready, key, location?.id]);
}
