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
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    useMemo,
} from "react";
import mqtt from "mqtt";
import { ConnectionStatus } from "@/enums/ConnectionStatus";

import Spot from "@/models/Spot";
import { SpotFilter } from "@/models/SpotFilter";
import {
    AGE_FILTER_REFRESH_INTERVAL_MS,
    RX_LIMIT,
    SPOT_BATCH_INTERVAL_MS,
    TX_LIMIT,
    MQTT_CLIENT_ID_PREFIX,
    PSK_REPORTER_MQTT_URL,
} from "@/consts/config";
import { ALL_CASES } from "@/consts";
import { useSettings } from "./SettingsContext";
import { MOCK_RX_SPOTS, MOCK_TX_SPOTS } from "@/demo";
import { Mode } from "@/enums/Mode";
import { gridStore } from "@/utils/gridStore";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import { mergeLateRx } from "@/utils/rxSpotStatus";
import { addTxSpots, withTxDistance } from "@/utils/spots";
import { gridToLocation } from "@/utils/geo";
import { isValidMaidenheadGrid } from "@/utils/radio";
import { useTick } from "@/hooks/useTick";

const startOfSecond = () => Math.floor(Date.now() / 1000) * 1000;

//portable calls have a "." in place of "/" in topics
const normalizeCall = (c) => c?.toUpperCase().replace(/\./g, "/");

const SpotDataContext = createContext(null);

export function SpotDataProvider({ children }) {
    const { settings } = useSettings();

    //every TX spot, newest first, before distances are added (see txSpots)
    const [rawTxSpots, setRawTxSpots] = useState(
        settings.demoMode ? MOCK_TX_SPOTS : [],
    );

    //where we are now, from the grid the dashboard is showing. Distances are
    //measured from it
    const [homeGrid, setHomeGrid] = useState(settings.grid);
    const home = useMemo(
        () =>
            homeGrid && isValidMaidenheadGrid(homeGrid)
                ? gridToLocation(homeGrid)
                : undefined,
        [homeGrid],
    );

    const txSpots = useMemo(
        () => rawTxSpots.map((spot) => withTxDistance(spot, home)),
        [rawTxSpots, home],
    );

    const txBatchRef = useRef([]);

    //RX spots from PSK Reporter, newest first: the latest of each station
    //on each band. Only collected while WSJT-X isn't the source
    const [rxSpots, setRxSpots] = useState(
        settings.demoMode ? MOCK_RX_SPOTS : [],
    );
    const rxBatchRef = useRef([]);
    const collectingRxRef = useRef(false);
    const usePskRx = PLATFORM !== Platform.DESKTOP || !settings.wsjtxEnabled;

    const [status, setStatus] = useState(
        settings.demoMode
            ? ConnectionStatus.CONNECTED
            : ConnectionStatus.CONNECTING,
    );

    const [filter, setFilter] = useState(new SpotFilter());

    //changes now and then while filtering by age, as spots age out
    const ageTick = useTick(
        AGE_FILTER_REFRESH_INTERVAL_MS,
        filter.age !== ALL_CASES,
    );

    const filteredTxSpots = useMemo(
        () => filter.filterTx(txSpots),
        [filter, txSpots, ageTick],
    );

    const clientRef = useRef(null);

    const [activeCallsign, setActiveCallsign] = useState("");
    const prevCallsignRef = useRef("");
    //there is nothing to connect for until there is a callsign
    const hasCallsign = Boolean(activeCallsign);

    const clearSpots = useCallback(() => {
        txBatchRef.current = [];
        setRawTxSpots([]);
        rxBatchRef.current = [];
        setRxSpots([]);
    }, []);

    //when the session began, on a whole second so the timer counts up with
    //the clock. A session is the spots collected since then: resetting it
    //(confirmResetSession in useDeleteData) also clears them
    const [sessionStart, setSessionStart] = useState(startOfSecond);
    const restartSession = useCallback(
        () => setSessionStart(startOfSecond()),
        [],
    );

    const mostRecentTxSpot = useMemo(() => {
        return filteredTxSpots[0];
    }, [filteredTxSpots]);

    const furthestTxSpot = useMemo(() => {
        //loop through, check for larger distance on each spot, return largest
        return filteredTxSpots.reduce(
            (max, s) => (!max || s.distance > max.distance ? s : max),
            undefined,
        );
    }, [filteredTxSpots]);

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

        for (const spot of MOCK_TX_SPOTS.toReversed()) {
            gridStore.addFromSpot(
                spot.receiverCall,
                spot.receiverLocation?.grid,
            );
        }
        for (const spot of MOCK_RX_SPOTS.toReversed()) {
            gridStore.addFromSpot(spot.senderCall, spot.senderLocation?.grid);
        }
    }, [settings.demoMode]);

    //connects once there is first a callsign, then stays connected, so spots
    //keep arriving while other screens are open
    useEffect(() => {
        if (!hasCallsign) return;

        const clientId = `${MQTT_CLIENT_ID_PREFIX}${crypto.randomUUID()}`;
        const client = mqtt.connect(PSK_REPORTER_MQTT_URL, {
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
            const isTx = normalizeCall(spot.senderCall) === myCall;
            const isRx = normalizeCall(spot.receiverCall) === myCall;

            if (isTx) {
                gridStore.addFromSpot(
                    spot.receiverCall,
                    spot.receiverLocation?.grid,
                );
                txBatchRef.current.push(spot);
            } else if (isRx && collectingRxRef.current) {
                gridStore.addFromSpot(
                    spot.senderCall,
                    spot.senderLocation?.grid,
                );
                rxBatchRef.current.push(spot);
            }
        });

        const errHandler = (err) => {
            console.error("MQTT connection error:", err);
            updateState();
        };

        client.on("error", errHandler);

        const timer = setInterval(() => {
            if (rxBatchRef.current.length > 0) {
                const rxBatch = rxBatchRef.current;
                rxBatchRef.current = [];
                setRxSpots((prev) => mergeLateRx(rxBatch, prev, RX_LIMIT));
            }

            if (txBatchRef.current.length < 1) return;

            const txBatch = txBatchRef.current;
            txBatchRef.current = [];
            setRawTxSpots((prev) => addTxSpots(txBatch, prev, TX_LIMIT));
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
            txBatchRef.current = [];
            setRawTxSpots([]);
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

    //subscribes to our RX spots (what we report hearing). Must be after the
    //effect that connects. Everything is forgotten when the callsign changes
    //or WSJT-X is turned on
    useEffect(() => {
        const client = clientRef.current;

        if (!client || !activeCallsign || !usePskRx) return;

        //the same as above, but with us as the receiver
        const c = activeCallsign.toUpperCase().replace(/\//g, ".");
        const topic = `pskr/filter/v2/+/+/+/${c}/+/+/+/+`;
        const subscribe = () => {
            client.subscribe(topic, (err) => {
                if (err) console.log(err);
            });
        };

        collectingRxRef.current = true;

        if (client.connected) {
            subscribe();
        }

        client.on("connect", subscribe);

        return () => {
            collectingRxRef.current = false;
            client.off("connect", subscribe);
            client.unsubscribe(topic);
            rxBatchRef.current = [];
            //as for spots, the mock ones are kept
            if (!settings.demoMode) setRxSpots([]);
        };
    }, [activeCallsign, usePskRx]);

    const value = useMemo(
        () => ({
            txSpots,
            clearSpots,
            sessionStart,
            restartSession,
            rxSpots,
            home,
            setHomeGrid,
            filteredTxSpots,
            ageTick,
            filter,
            setFilter,
            status,
            furthestTxSpot,
            mostRecentTxSpot,
            activeCallsign,
            setActiveCallsign,
        }),
        [
            txSpots,
            clearSpots,
            sessionStart,
            restartSession,
            rxSpots,
            home,
            setHomeGrid,
            filteredTxSpots,
            ageTick,
            filter,
            setFilter,
            status,
            furthestTxSpot,
            mostRecentTxSpot,
            activeCallsign,
            setActiveCallsign,
        ],
    );

    return (
        <SpotDataContext.Provider value={value}>
            {children}
        </SpotDataContext.Provider>
    );
}

export function useSpotData() {
    return useContext(SpotDataContext);
}
