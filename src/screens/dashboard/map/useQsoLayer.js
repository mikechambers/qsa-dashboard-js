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
import { QSO_LAYER } from "./config";
import { getRxSpotMapCoordinates } from "./spotCoordinates";
import { getQsoIconId, getQsoSignal } from "./qsoIcon";
import { getQsoMark } from "@/enums/QsoMark";

//draws a marker for each QSO, colored by the report we sent. qsos are the ones the filters leave. A QSO
//without a grid has nowhere to go, so is left off
export function useQsoLayer(map, ready, qsos) {
    useEffect(() => {
        if (!map || !ready) return;

        const features = qsos
            .filter((qso) => qso.senderLocation)
            .map((qso) => ({
                type: "Feature",
                geometry: {
                    type: "Point",
                    //the same point as the station's spots and pin
                    coordinates: getRxSpotMapCoordinates(qso),
                },
                properties: {
                    qsoId: qso.id,
                    icon: getQsoIconId(getQsoSignal(qso.snr), getQsoMark(qso)),
                    time: qso.date.getTime(),
                },
            }));

        map.getSource(QSO_LAYER)?.setData({
            type: "FeatureCollection",
            features,
        });
    }, [map, ready, qsos]);
}
