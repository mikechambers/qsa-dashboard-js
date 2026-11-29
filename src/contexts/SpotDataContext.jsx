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

import {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
    useMemo,
} from "react";
import mqtt from "mqtt";
import { ConnectionStatus } from "../enums/ConnectionStatus";

import Spot from "../models/Spot";
import { SpotFilter } from "../models/SpotFilter";
import {
    AGE_FILTER_REFRESH_MS,
    HEARD_LIMIT,
    SPOT_BATCH_INTERVAL_MS,
    SPOT_LIMIT,
} from "@/consts/config";
import { ALL_CASES } from "@/consts";
import { useSettings } from "./SettingsContext";
import { MOCK_HEARD_SPOTS, MOCK_SPOTS } from "@/debug";
import { Mode } from "@/enums/Mode";
import { gridStore } from "@/utils/gridStore";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import { mergeLateHeard } from "@/utils/activeStations";
import { addSeenSpots, withSeenDistance } from "@/utils/spots";
import { gridToLocation } from "@/utils/geo";
import { isValidMaidenHeadGrid } from "@/utils/radio";

//portable calls have a "." in place of "/" in topics
const normalizeCall = (c) => c?.toUpperCase().replace(/\./g, "/");

const SpotDataContext = createContext(null);

export function SpotDataProvider({ children }) {
    const { settings } = useSettings();

    //every report of someone hearing us, newest first
    const [reports, setReports] = useState(settings.demoMode ? MOCK_SPOTS : []);

    //where we are now, from the grid the dashboard is showing. Distances are
    //measured from it
    const [homeGrid, setHomeGrid] = useState(settings.grid);
    const home = useMemo(
        () =>
            homeGrid && isValidMaidenHeadGrid(homeGrid)
                ? gridToLocation(homeGrid)
                : undefined,
        [homeGrid],
    );

    const seenSpots = useMemo(
        () => reports.map((spot) => withSeenDistance(spot, home)),
        [reports, home],
    );

    const batchRef = useRef([]);

    //stations we have heard according to PSK Reporter, newest first: the
    //latest of each station on each band. Only collected while WSJT-X isn't
    //the source
    const [heardSpots, setHeardSpots] = useState(
        settings.demoMode ? MOCK_HEARD_SPOTS : [],
    );
    const heardBatchRef = useRef([]);
    const collectingHeardRef = useRef(false);
    const usePskHeard = PLATFORM !== Platform.DESKTOP || !settings.wsjtxEnabled;

    const [status, setStatus] = useState(
        settings.demoMode
            ? ConnectionStatus.CONNECTED
            : ConnectionStatus.CONNECTING,
    );

    const [filter, setFilter] = useState(new SpotFilter());

    //changes now and then while filtering by age, as spots age out
    const [ageTick, setAgeTick] = useState(0);
    const filteringByAge = filter.age !== ALL_CASES;
    useEffect(() => {
        if (!filteringByAge) return;

        const timer = setInterval(
            () => setAgeTick((t) => t + 1),
            AGE_FILTER_REFRESH_MS,
        );
        return () => clearInterval(timer);
    }, [filteringByAge]);

    const filteredSeenSpots = useMemo(
        () => filter.filterSeen(seenSpots),
        [filter, seenSpots, ageTick],
    );

    const clientRef = useRef(null);

    const [activeCallsign, setActiveCallsign] = useState("");
    const prevCallsignRef = useRef("");
    //there is nothing to connect for until there is a callsign
    const hasCallsign = Boolean(activeCallsign);

    const clearSpots = () => {
        batchRef.current = [];
        setReports([]);
        heardBatchRef.current = [];
        setHeardSpots([]);
    };

    const mostRecentSpot = useMemo(() => {
        return filteredSeenSpots[0];
    }, [filteredSeenSpots]);

    const furthestSpot = useMemo(() => {
        //loop through, check for larger distance on each spot, return largest
        return filteredSeenSpots.reduce(
            (max, s) => (!max || s.distance > max.distance ? s : max),
            undefined,
        );
    }, [filteredSeenSpots]);

    const updateState = () => {
        if (settings.demoMode) return;

        const client = clientRef.current;

        if (!client) {
            setStatus(ConnectionStatus.DISCONNECTED);
            return;
        }

        if (client.connected) {
            setStatus(ConnectionStatus.CONNECTED);
        } else if (client.reconnecting) {
            setStatus(ConnectionStatus.CONNECTING);
        } else {
            setStatus(ConnectionStatus.DISCONNECTED);
        }
    };

    //demo spots don't arrive as messages, so add their grids here. Oldest
    //first, so the newest wins
    useEffect(() => {
        if (!settings.demoMode) return;

        for (const spot of MOCK_SPOTS.toReversed()) {
            gridStore.addReported(
                spot.receiverCall,
                spot.receiverLocation?.grid,
            );
        }
        for (const spot of MOCK_HEARD_SPOTS.toReversed()) {
            gridStore.addReported(spot.senderCall, spot.senderLocation?.grid);
        }
    }, [settings.demoMode]);

    //connects once there is first a callsign, then stays connected, so spots
    //keep arriving while other screens are open
    useEffect(() => {
        if (!hasCallsign) return;

        const clientId = `qsa-dashboard-w6msh-${crypto.randomUUID()}`;
        const client = mqtt.connect("wss://mqtt.pskreporter.info:1886", {
            clientId: clientId,
        });

        clientRef.current = client;

        client.on("connect", updateState);
        client.on("reconnect", updateState);
        client.on("offline", updateState);
        client.on("close", updateState);
        client.on("end", updateState);

        client.on("message", (topic, message) => {
            let spot;
            try {
                const json = message.toString();
                spot = Spot.fromData(JSON.parse(json));

                if (spot.mode === Mode.UNKNOWN) {
                    console.log("UNKNOWN MODE", json);
                }
            } catch (e) {
                console.error("Error parsing Spot JSON. Skipping.", e);
                return;
            }

            //one for a callsign we have switched away from can still arrive,
            //and is neither
            const myCall = normalizeCall(prevCallsignRef.current);
            const sentByUs = normalizeCall(spot.senderCall) === myCall;
            const heardByUs = normalizeCall(spot.receiverCall) === myCall;

            //someone heard us
            if (sentByUs) {
                gridStore.addReported(
                    spot.receiverCall,
                    spot.receiverLocation?.grid,
                );
                batchRef.current.push(spot);
            } else if (heardByUs && collectingHeardRef.current) {
                gridStore.addReported(
                    spot.senderCall,
                    spot.senderLocation?.grid,
                );
                heardBatchRef.current.push(spot);
            }
        });

        const errHandler = (err) => {
            console.error("MQTT connection error:", err);
            updateState();
        };

        client.on("error", errHandler);

        const timer = setInterval(() => {
            if (heardBatchRef.current.length > 0) {
                const heardBatch = heardBatchRef.current;
                heardBatchRef.current = [];
                setHeardSpots((prev) =>
                    mergeLateHeard(heardBatch, prev, HEARD_LIMIT),
                );
            }

            if (batchRef.current.length < 1) return;

            const batch = batchRef.current;
            batchRef.current = [];
            setReports((prev) => addSeenSpots(batch, prev, SPOT_LIMIT));
        }, SPOT_BATCH_INTERVAL_MS);

        return () => {
            clearInterval(timer);
            client.end();

            client.off("connect", updateState);
            client.off("reconnect", updateState);
            client.off("offline", updateState);
            client.off("close", updateState);
            client.off("end", updateState);
            client.off("error", errHandler);

            clientRef.current = null;
        };
    }, [hasCallsign]);

    //re-run when the active callsign changes
    useEffect(() => {
        const client = clientRef.current;

        const callsign = activeCallsign;

        if (!client || !callsign) return;

        //switching to a different callsign: the old spots no longer apply
        if (
            !settings.demoMode &&
            prevCallsignRef.current &&
            prevCallsignRef.current !== callsign
        ) {
            batchRef.current = [];
            setReports([]);
        }
        prevCallsignRef.current = callsign;

        //https://groups.io/g/pskr-mqtt/topic/122136550
        const c = callsign.toUpperCase().replace(/\//g, ".");
        let topic = `pskr/filter/v2/+/+/${c}/+/+/+/+/+`;
        const subscribe = () => {
            client.subscribe(topic, (err) => {
                if (!err) {
                    console.log("subscribed");
                } else {
                    console.log(err);
                }
            });
        };

        if (client.connected) {
            subscribe();
        }

        client.on("connect", subscribe);

        return () => {
            client.off("connect", subscribe);

            //even while disconnected, or mqtt would subscribe to it again when
            //it reconnects
            client.unsubscribe(topic);
        };
    }, [activeCallsign]);

    //the reports we have sent, of stations we heard. Must be after the effect
    //that connects. Everything is forgotten when the callsign changes or WSJT-X
    //is turned on
    useEffect(() => {
        const client = clientRef.current;

        if (!client || !activeCallsign || !usePskHeard) return;

        //the same as above, but with us as the receiver
        const c = activeCallsign.toUpperCase().replace(/\//g, ".");
        const topic = `pskr/filter/v2/+/+/+/${c}/+/+/+/+`;
        const subscribe = () => {
            client.subscribe(topic, (err) => {
                if (err) console.log(err);
            });
        };

        collectingHeardRef.current = true;

        if (client.connected) {
            subscribe();
        }

        client.on("connect", subscribe);

        return () => {
            collectingHeardRef.current = false;
            client.off("connect", subscribe);
            client.unsubscribe(topic);
            heardBatchRef.current = [];
            //as for spots, the mock ones are kept
            if (!settings.demoMode) setHeardSpots([]);
        };
    }, [activeCallsign, usePskHeard]);

    return (
        <SpotDataContext.Provider
            value={{
                seenSpots,
                clearSpots,
                heardSpots,
                home,
                setHomeGrid,
                filteredSeenSpots,
                ageTick,
                filter,
                setFilter,
                status,
                furthestSpot,
                mostRecentSpot,
                activeCallsign,
                setActiveCallsign,
            }}
        >
            {children}
        </SpotDataContext.Provider>
    );
}

export function useSpotData() {
    return useContext(SpotDataContext);
}
