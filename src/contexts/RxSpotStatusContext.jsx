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

import { useEffect, useMemo, useState } from "react";
import { RX_STATUS_REFRESH_MS } from "@/consts/config";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { Band } from "@/enums/Band";
import { RxSpotStatusContext } from "@/hooks/useRxSpotStatuses";
import { useRxSpots } from "@/hooks/useRxSpots";
import { useSpotData } from "@/contexts/SpotDataContext";
import {
    getRxSpotStatuses,
    getWorkingCall,
    isMappable,
} from "@/utils/rxSpotStatus";
import { gridStore, withKnownGrid } from "@/utils/gridStore";
import { withRxDistance } from "@/utils/spots";

//works out the RX spot statuses, once for everything that shows them.
//Must be inside SpotDataProvider and WsjtxProvider
export function RxSpotStatusProvider({ children }) {
    const { home } = useSpotData();
    const { connected, status } = useWsjtx();
    const rxSpots = useRxSpots();

    //recalculate now and then so CQs expire and ages stay current
    const [tick, setTick] = useState(0);
    const any = rxSpots.length > 0;
    useEffect(() => {
        if (!any) return;

        const timer = setInterval(
            () => setTick((t) => t + 1),
            RX_STATUS_REFRESH_MS,
        );
        return () => clearInterval(timer);
    }, [any]);

    const band = status
        ? Band.fromFrequency(status.dialFrequency)
        : undefined;
    const myCall = status?.deCall;
    const workingCall = getWorkingCall(status);

    //a new array each tick, so that what uses it rerenders
    const rxSpotStatuses = useMemo(() => {
        //a station we have no grid for isn't shown anywhere, even one calling
        //us or being worked. WSJT-X covers those
        return getRxSpotStatuses(rxSpots, {
            band,
            myCall,
            workingCall,
            live: connected,
        })
            .map((rxSpotStatus) => ({
                ...rxSpotStatus,
                spot: withRxDistance(
                    withKnownGrid(rxSpotStatus.spot, gridStore),
                    home,
                ),
            }))
            .filter((rxSpotStatus) => isMappable(rxSpotStatus.spot));
    }, [rxSpots, tick, connected, band, myCall, workingCall, home]);

    return (
        <RxSpotStatusContext.Provider value={rxSpotStatuses}>
            {children}
        </RxSpotStatusContext.Provider>
    );
}
