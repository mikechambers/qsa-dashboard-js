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

import { isCqDx } from "@/enums/StationType";
import { getCSSColorForSNR } from "@/utils/view";
import {
    getSpotMapCoordinates,
    getStationMapCoordinates,
} from "./spotCoordinates";
import { getStationColor, getStationSignal } from "./stationIcons";

//what the map needs to show the selection, from either a Spot or a station
//(from getActiveStations). undefined if there is nowhere to show it
//
//  key
//  coordinates: where its marker is drawn (jitter included)
//  at: where it is, for moving the map to it
//  color, line (draw a line from home)
//  stationType, signal, dx: for the pin (see stationIcons). Not set for a spot
export function getSelectionTarget(key, spot, station) {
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

    if (station) {
        const signal = getStationSignal(station.type, station.spot.snr);

        return {
            key,
            coordinates: getStationMapCoordinates(station.spot),
            at: station.spot.senderLocation.coordinates,
            color: getStationColor(station.type, signal),
            stationType: station.type,
            signal,
            dx: isCqDx(station.type, station.spot),
            //calling us and being worked already have a line from home
            line: !station.callingYou && !station.working,
        };
    }
}
