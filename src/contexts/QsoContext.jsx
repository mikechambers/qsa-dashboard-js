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
import { loadCallsignLookup } from "@/utils/callsignLookup";
import { getDXCCEntity } from "@/utils/geo";
import { useSpotData } from "./SpotDataContext";
import { useSettings } from "./SettingsContext";
import { useZonePolygons } from "@/hooks/useZonePolygons";
import { isZoneType } from "@/screens/dashboard/map/zoneData";
import { getNewRegions } from "@/utils/newRegions";
import { getWorkedGrids, importAdif, loadQsos } from "@/utils/qsos";
import { addSavedQsos, clearSavedQsos, readSavedQsos } from "@/utils/qsoStore";
import { withRxDistance } from "@/utils/spots";

const QsoContext = createContext(null);

//the QSOs imported from a log, kept between visits. Unlike spots they never
//time out. The filters apply to them the same as to spots
export function QsoProvider({ children }) {
    const { home, filter, ageTick } = useSpotData();
    const { settings } = useSettings();

    //every QSO, newest first, before distances are added. Empty until the
    //saved ones have loaded
    const [rawQsos, setRawQsos] = useState([]);
    //the latest, so two imports in a row both count
    const latestRef = useRef(rawQsos);

    const update = useCallback((next) => {
        latestRef.current = next;
        setRawQsos(next);
    }, []);

    //loading the saved QSOs, then each change, one after another, so a change
    //never starts from QSOs that haven't loaded or finished saving
    const queueRef = useRef();
    const enqueue = useCallback(
        (work) => {
            queueRef.current ??= readSavedQsos()
                .then((saved) => update(loadQsos(saved)))
                .catch((error) =>
                    console.error("Could not load the saved QSOs", error),
                );

            const run = queueRef.current.then(work);
            //a change that fails doesn't stop the ones after it
            queueRef.current = run.catch(() => {});
            return run;
        },
        [update],
    );

    //load as soon as the app starts
    useEffect(() => {
        enqueue(() => {});
    }, [enqueue]);

    //many logs (WSJT-X's included) don't have the country, so it is worked
    //out from the callsign. The data is large, so only loaded when needed
    const [lookupCallsign, setLookupCallsign] = useState();
    const needsLookup = !lookupCallsign && rawQsos.some((q) => !q.senderDXCC);

    useEffect(() => {
        if (!needsLookup) return;

        let cancelled = false;
        loadCallsignLookup()
            .then((lookup) => !cancelled && setLookupCallsign(() => lookup))
            .catch((error) =>
                console.error("Could not load callsign data", error),
            );
        return () => {
            cancelled = true;
        };
    }, [needsLookup]);

    //ids of the QSOs logged in WSJT-X this session (since the app started or
    //the session was reset). Not saved, so they are only marked until it
    //restarts
    const [sessionIds, setSessionIds] = useState(() => new Set());

    //with the grid overlay on, the squares or zones (whichever it shows) first
    //worked this session: { type, count, qsoIds }, or null with the grid off
    //(or zones still loading). From every QSO, whatever the filters, and on
    //any band, so a filter never makes one look new
    const gridType = settings.showGridOverlay ? settings.gridType : null;
    const zones = useZonePolygons(gridType);
    const newRegions = useMemo(() => {
        if (!gridType || (isZoneType(gridType) && !zones)) return null;
        return {
            type: gridType,
            ...getNewRegions(rawQsos, gridType, zones, (q) =>
                sessionIds.has(q.id),
            ),
        };
    }, [rawQsos, gridType, zones, sessionIds]);

    //distance is from where we are now, like spots. session marks the ones
    //logged this session, and newRegion the ones of those in a new square or
    //zone (see newRegions)
    const qsos = useMemo(
        () =>
            rawQsos.map((qso) => {
                const info =
                    !qso.senderDXCC && lookupCallsign
                        ? lookupCallsign(qso.senderCall)
                        : undefined;
                const withCountry = info
                    ? qso.with({ senderDXCC: getDXCCEntity(info.dxccCode) })
                    : qso;
                const marked = sessionIds.has(qso.id)
                    ? withCountry.with({
                          session: true,
                          newRegion: Boolean(newRegions?.qsoIds.has(qso.id)),
                      })
                    : withCountry;
                return withRxDistance(marked, home);
            }),
        [rawQsos, home, lookupCallsign, sessionIds, newRegions],
    );

    const filteredQsos = useMemo(
        () => filter.filterQsos(qsos),
        [filter, qsos, ageTick],
    );

    //adds the QSOs in the text of an ADIF file. options are importAdif's,
    //plus session: true for QSOs just logged in WSJT-X, to mark them.
    //Resolves with { added, duplicates, skipped, otherModes, kept,
    //otherModeQsos, total } (see importAdif). Rejects if they can't be saved,
    //leaving the QSOs as they were
    const importAdifText = useCallback(
        (text, { session = false, ...options } = {}) =>
            enqueue(async () => {
                const result = importAdif(text, latestRef.current, options);
                //only the new ones are written
                await addSavedQsos(result.addedQsos);
                update(result.qsos);

                if (session && result.kept.length) {
                    setSessionIds(
                        (prev) =>
                            new Set([...prev, ...result.kept.map((q) => q.id)]),
                    );
                }

                return {
                    added: result.added,
                    duplicates: result.duplicates,
                    skipped: result.skipped,
                    otherModes: result.otherModes,
                    kept: result.kept,
                    otherModeQsos: result.otherModeQsos,
                    total: result.qsos.length,
                };
            }),
        [enqueue, update],
    );

    const clearQsos = useCallback(
        () =>
            enqueue(async () => {
                await clearSavedQsos();
                update([]);
                setSessionIds(new Set());
            }).catch((error) =>
                console.error("Could not delete the QSOs", error),
            ),
        [enqueue, update],
    );

    //for a session reset: the QSOs are kept, but are no longer marked as
    //from this session
    const clearSessionQsos = useCallback(() => setSessionIds(new Set()), []);

    //every grid in the log, whatever the filters, so a station isn't called
    //new just because a filter hides the QSO with it
    const workedGrids = useMemo(() => getWorkedGrids(rawQsos), [rawQsos]);

    //the QSOs logged in WSJT-X this session, newest first
    const sessionQsos = useMemo(() => qsos.filter((q) => q.session), [qsos]);

    const value = useMemo(
        () => ({
            qsos,
            filteredQsos,
            sessionQsos,
            newRegions,
            workedGrids,
            importAdifText,
            clearQsos,
            clearSessionQsos,
        }),
        [
            qsos,
            filteredQsos,
            sessionQsos,
            newRegions,
            workedGrids,
            importAdifText,
            clearQsos,
            clearSessionQsos,
        ],
    );

    return <QsoContext.Provider value={value}>{children}</QsoContext.Provider>;
}

export function useQsos() {
    return useContext(QsoContext);
}
