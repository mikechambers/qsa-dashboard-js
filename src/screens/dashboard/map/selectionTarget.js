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

import { isCqDx, SpotType } from "@/enums/SpotType";
import { isNewGrid } from "@/utils/qsos";
import { getQsoColor, getQsoSignal } from "./qsoIcon";
import { getCSSColorForSNR } from "@/utils/view";
import {
    getSpotMapCoordinates,
    getRxSpotMapCoordinates,
} from "./spotCoordinates";
import { getRxSpotColor, getRxSpotSignal } from "./rxSpotIcons";

//what the map needs to show the selection, from a Spot, an RX spot status
//(from getRxSpotStatuses) or a QSO. undefined if there is nowhere to show it
//
//  key
//  coordinates: where its marker is drawn (jitter included)
//  at: where it is, for moving the map to it
//  color, line (draw a line from home)
//  spotType, signal, dx, newGrid: for the pin (see rxSpotIcons). Not set for
//  a spot
//workedGrids is from the log, to mark a CQ from a new grid
export function getSelectionTarget(key, spot, rxSpotStatus, qso, workedGrids) {
    if (spot) {
        if (!spot.receiverLocation) return;

        return {
            key,
            coordinates: getSpotMapCoordinates(spot),
            at: spot.receiverLocation.coordinates,
            color: getCSSColorForSNR(spot.snr),
            line: true,
        };
    }

    if (rxSpotStatus) {
        const signal = getRxSpotSignal(
            rxSpotStatus.type,
            rxSpotStatus.spot.snr,
        );

        return {
            key,
            coordinates: getRxSpotMapCoordinates(rxSpotStatus.spot),
            at: rxSpotStatus.spot.senderLocation.coordinates,
            color: getRxSpotColor(rxSpotStatus.type, signal),
            spotType: rxSpotStatus.type,
            signal,
            dx: isCqDx(rxSpotStatus.type, rxSpotStatus.spot),
            newGrid:
                rxSpotStatus.type === SpotType.CQ &&
                isNewGrid(rxSpotStatus.spot.senderLocation?.grid, workedGrids),
            //calling us and being worked already have a line from home
            line: !rxSpotStatus.callingYou && !rxSpotStatus.working,
        };
    }

    if (qso?.senderLocation) {
        return {
            key,
            coordinates: getRxSpotMapCoordinates(qso),
            at: qso.senderLocation.coordinates,
            color: getQsoColor(getQsoSignal(qso.snr)),
            line: true,
        };
    }
}
