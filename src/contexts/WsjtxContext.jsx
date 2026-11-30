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
    useMemo,
    useRef,
    useState,
} from "react";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import {
    configureWsjtx,
    listenForIgnoredWsjtx,
    listenToWsjtxSpots,
} from "@/utils/wsjtx";
import { useSettings } from "@/contexts/SettingsContext";
import { applyStatus } from "@/utils/wsjtxSpots";
import {
    RX_SPOT_LOG_LIMIT,
    RX_LIMIT,
    WSJTX_BATCH_INTERVAL_MS,
    WSJTX_TIMEOUT_MS,
} from "@/consts/config";
import { mergeRx } from "@/utils/rxSpotStatus";
import { IS_DEV } from "@/consts";
import { WsjtxMessageType } from "@/enums/WsjtxMessageType";
import { ListenErrorKind } from "@/enums/ListenErrorKind";

const WsjtxContext = createContext(null);

//must be inside SettingsProvider
export function WsjtxProvider({ children }) {
    const { settings } = useSettings();
    const { wsjtxEnabled, wsjtxAddress, wsjtxPort } = settings;
    const desktop = PLATFORM === Platform.DESKTOP;

    const [error, setError] = useState(null); //why we aren't listening
    const [attempt, setAttempt] = useState(0); //changes to try again
    const [connected, setConnected] = useState(false);
    const [status, setStatus] = useState(null);
    //every RX spot from WSJT-X, newest first, up to RX_SPOT_LOG_LIMIT
    const [rxSpotLog, setRxSpotLog] = useState([]);
    //the latest spot of each station on each band, newest first. Kept after
    //WSJT-X closes
    const [rxSpots, setRxSpots] = useState([]);

    //a second WSJT-X that is being ignored, as { sender, id }. Only one is
    //supported, so status and spots here are always from a single instance
    const [ignored, setIgnored] = useState(null);

    const rxBatchRef = useRef([]);
    const lastIgnoredRef = useRef(0);
    const lastHeardRef = useRef(0);

    //(re)starts the listener whenever its settings change
    useEffect(() => {
        if (!desktop) return;

        let current = true; //false once the settings have changed again
        configureWsjtx({
            enabled: wsjtxEnabled,
            address: wsjtxAddress,
            port: wsjtxPort,
        }).catch((e) => {
            console.error("WSJT-X: could not listen", e);
            if (!current) return;
            //anything but a ListenError is a message
            setError(
                e?.kind
                    ? e
                    : { kind: ListenErrorKind.OTHER, message: String(e) },
            );
        });

        return () => {
            current = false;
            setError(null);
        };
    }, [desktop, wsjtxEnabled, wsjtxAddress, wsjtxPort, attempt]);

    useEffect(() => {
        if (!desktop || !wsjtxEnabled) return;

        const stopListening = listenToWsjtxSpots((message, spot) => {
            //not in release builds, as a busy band is a steady stream
            if (IS_DEV) {
                if (spot) console.log("spot", spot.text, spot);
                else console.log("wsjtx", message);
            }

            if (message.type === WsjtxMessageType.CLOSE) {
                setConnected(false);
                setStatus(null);
                return;
            }

            //any other message means WSJT-X is there
            lastHeardRef.current = Date.now();
            setConnected(true);

            if (message.type === WsjtxMessageType.STATUS) {
                setStatus(message);

                //spots that got here before the first status have no band yet
                const apply = (d) => applyStatus(d, message);
                rxBatchRef.current = rxBatchRef.current.map(apply);
                setRxSpotLog((prev) => {
                    const next = prev.map(apply);
                    //keep the same array if nothing changed, to not rerender
                    return next.some((d, i) => d !== prev[i]) ? next : prev;
                });
                setRxSpots((prev) => {
                    const next = prev.map(apply);
                    return next.some((d, i) => d !== prev[i])
                        ? mergeRx(next, [], RX_LIMIT)
                        : prev;
                });
            }
            if (spot) rxBatchRef.current.unshift(spot);
        });

        const stopIgnored = listenForIgnoredWsjtx((next) => {
            lastIgnoredRef.current = Date.now();
            setIgnored((prev) => (prev?.sender === next.sender ? prev : next));
        });

        const timer = setInterval(() => {
            //the second one has stopped sending
            if (Date.now() - lastIgnoredRef.current > WSJTX_TIMEOUT_MS) {
                setIgnored(null);
            }

            if (Date.now() - lastHeardRef.current > WSJTX_TIMEOUT_MS) {
                setConnected(false);
                setStatus(null);
            }

            if (rxBatchRef.current.length > 0) {
                const batch = rxBatchRef.current;
                rxBatchRef.current = [];
                setRxSpotLog((prev) =>
                    [...batch, ...prev].slice(0, RX_SPOT_LOG_LIMIT),
                );
                setRxSpots((prev) => mergeRx(batch, prev, RX_LIMIT));
            }
        }, WSJTX_BATCH_INTERVAL_MS);

        return () => {
            clearInterval(timer);
            stopListening();
            stopIgnored();
            setIgnored(null);

            //what we heard was from the old connection
            rxBatchRef.current = [];
            lastHeardRef.current = 0;
            setConnected(false);
            setStatus(null);
            setRxSpotLog([]);
            setRxSpots([]);
        };
    }, [desktop, wsjtxEnabled, wsjtxAddress, wsjtxPort]);

    //forget everything heard so far
    const clearRxSpots = useCallback(() => {
        rxBatchRef.current = [];
        setRxSpotLog([]);
        setRxSpots([]);
    }, []);

    //try to listen again, after an error
    const retry = useCallback(() => setAttempt((n) => n + 1), []);

    const value = useMemo(
        () => ({
            //false in the web version or when turned off, so UI can hide
            //itself
            available: desktop && wsjtxEnabled,
            error,
            retry,
            connected,
            status,
            ignored,
            rxSpotLog,
            rxSpots,
            clearRxSpots,
        }),
        [
            desktop,
            wsjtxEnabled,
            error,
            retry,
            connected,
            status,
            ignored,
            rxSpotLog,
            rxSpots,
            clearRxSpots,
        ],
    );

    return (
        <WsjtxContext.Provider value={value}>{children}</WsjtxContext.Provider>
    );
}

export function useWsjtx() {
    return useContext(WsjtxContext);
}
