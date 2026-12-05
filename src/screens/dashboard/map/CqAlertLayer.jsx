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

import { useEffect, useRef } from "react";
import { CQ_ALERT_COOLDOWN_MS } from "@/consts/config";
import { useSettings } from "@/contexts/SettingsContext";
import { useSpotData } from "@/contexts/SpotDataContext";
import { useQsos } from "@/contexts/QsoContext";
import { useRxSpotStatuses } from "@/contexts/RxSpotStatusContext";
import { useShownRxSpotStatuses } from "@/hooks/useFilteredRxSpotStatuses";
import { useCqAlertAvailable } from "@/hooks/useCqAlert";
import {
    getCqAlertCalls,
    getHeardTimes,
    isInBounds,
} from "@/utils/cqAlert";
import {
    listenForAlertSoundUnlock,
    playAlertSound,
} from "@/utils/alertSound";
import { getRxSpotMapCoordinates } from "./spotCoordinates";

//plays a sound when a CQ from a new grid (the + on its pin) is heard on the
//visible part of the map. Only when stations are heard: panning to one
//already on the map doesn't alert. Several at once play one sound, and each
//callsign alerts at most once every CQ_ALERT_COOLDOWN_MS. Desktop only (see
//useCqAlertAvailable). A separate component, like RxSpotLayer, so updates
//don't rerender the map. Draws nothing
export const CqAlertLayer = ({ map, ready }) => {
    const { settings } = useSettings();
    const { sessionStart } = useSpotData();
    const { workedGrids } = useQsos();
    const allStatuses = useRxSpotStatuses();
    const shownStatuses = useShownRxSpotStatuses();
    const available = useCqAlertAvailable();
    const on = settings.cqAlert && available;

    //when each station was last heard, as of the last update. Kept for all
    //of them, filtered or not, so changing a filter doesn't make old CQs look
    //new. Undefined until the first update, which never alerts
    const heardTimesRef = useRef();
    //callsign => when it last alerted
    const lastAlertsRef = useRef(new Map());

    //a new session starts the cooldowns over
    useEffect(() => {
        lastAlertsRef.current = new Map();
    }, [sessionStart]);

    //sound needs a click or key press first
    useEffect(() => {
        if (!on) return;
        return listenForAlertSoundUnlock();
    }, [on]);

    //runs only when the stations change, not when the map moves or a filter
    //or setting changes, so none of those can make a CQ alert. The rest is
    //read as it is at that moment
    useEffect(() => {
        const heardTimes = heardTimesRef.current;
        heardTimesRef.current = getHeardTimes(allStatuses);

        if (!on || !heardTimes || !map || !ready) return;

        const now = Date.now();
        const lastAlerts = lastAlertsRef.current;

        //forget the ones whose cooldown is over, so the list doesn't grow
        for (const [call, time] of lastAlerts) {
            if (now - time >= CQ_ALERT_COOLDOWN_MS) lastAlerts.delete(call);
        }

        const b = map.getBounds();
        const bounds = {
            west: b.getWest(),
            south: b.getSouth(),
            east: b.getEast(),
            north: b.getNorth(),
        };

        const calls = getCqAlertCalls(shownStatuses, {
            heardTimes,
            workedGrids,
            lastAlerts,
            isVisible: ({ spot }) =>
                isInBounds(getRxSpotMapCoordinates(spot), bounds),
            now,
            cooldownMs: CQ_ALERT_COOLDOWN_MS,
        });

        if (calls.length === 0) return;

        for (const call of calls) lastAlerts.set(call, now);
        playAlertSound();
    }, [allStatuses]);

    return null;
};
