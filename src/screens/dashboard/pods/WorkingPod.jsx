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

import { useRxSpotStatuses } from "@/contexts/RxSpotStatusContext";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { getWorkingCall } from "@/utils/rxSpotStatus";
import { rxSpotStatusRow } from "@/utils/tableRows";
import { SpotPod } from "./SpotPod";

//the station WSJT-X is working. Desktop only, like WsjtxPod. It isn't
//filtered, so it shows whatever the filters are. A station without a known
//grid isn't on the map, so only its call shows and it can't be selected
export const WorkingPod = ({ compact }) => {
    const { available, status } = useWsjtx();
    const rxSpotStatuses = useRxSpotStatuses();

    if (!available) return null;

    const working = rxSpotStatuses.find((s) => s.working);
    const workingCall = getWorkingCall(status);

    const row = working
        ? rxSpotStatusRow(working)
        : workingCall && { call: workingCall };

    return (
        <SpotPod
            row={row}
            title="Working"
            tooltip="Station you are working"
            compact={compact}
        />
    );
};
