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

import { createContext, useCallback, useContext, useMemo } from "react";
import { UnitType } from "@/enums/UnitType";
import { TimeMode } from "@/enums/TimeMode";
import { DisplayMode } from "@/enums/DisplayMode";
import { GridType } from "@/enums/GridType";
import { ElevationValue } from "@/lib/twilight";

import {
    CALLSIGN_DEFAULT,
    CQ_ALERT_ENABLED_DEFAULT,
    DEMO_MODE_ENABLED_DEFAULT,
    DISPLAY_MAX_DISTANCE_DEFAULT,
    DISPLAY_MODE_DEFAULT,
    DISTANCE_OVERLAY_ENABLED_DEFAULT,
    DISTANCE_RINGS_ENABLED_DEFAULT,
    GREYLINE_ELEVATION_VALUES_DEFAULT,
    GREYLINE_ENABLED_DEFAULT,
    GRID_OVERLAY_ENABLED_DEFAULT,
    GRID_TYPE_DEFAULT,
    GRID_FILL_ENABLED_DEFAULT,
    GRID_DEFAULT,
    IMPORT_KNOWN_MODES_ONLY_DEFAULT,
    OFFLINE_MAP_ENABLED_DEFAULT,
    TIME_MODE_DEFAULT,
    UNIT_TYPE_DEFAULT,
    WSJTX_ADDRESS_DEFAULT,
    WSJTX_ENABLED_DEFAULT,
    WSJTX_LOG_QSOS_DEFAULT,
    WSJTX_PORT_DEFAULT,
} from "@/consts/settings";
import { usePersisted } from "@/hooks/usePersisted";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
    const [callsign, setCallsign] = usePersisted("callsign", CALLSIGN_DEFAULT);

    const [grid, setGrid] = usePersisted("grid", GRID_DEFAULT);

    //the connection to WSJT-X. Desktop only
    const [wsjtxEnabled, setWsjtxEnabled] = usePersisted(
        "wsjtxEnabled",
        WSJTX_ENABLED_DEFAULT,
    );

    const [wsjtxAddress, setWsjtxAddress] = usePersisted(
        "wsjtxAddress",
        WSJTX_ADDRESS_DEFAULT,
    );

    const [wsjtxPort, setWsjtxPort] = usePersisted(
        "wsjtxPort",
        WSJTX_PORT_DEFAULT,
    );

    //add contacts logged in WSJT-X to the QSOs. Desktop only
    const [wsjtxLogQsos, setWsjtxLogQsos] = usePersisted(
        "wsjtxLogQsos",
        WSJTX_LOG_QSOS_DEFAULT,
    );

    const [unitType, setUnitType] = usePersisted("unitType", UNIT_TYPE_DEFAULT);

    const [timeMode, setTimeMode] = usePersisted("timeMode", TIME_MODE_DEFAULT);

    const [displayMode, setDisplayMode] = usePersisted(
        "displayMode",
        DISPLAY_MODE_DEFAULT,
    );

    const [showGreyline, setShowGreylineValue] = usePersisted(
        "showGreyline",
        GREYLINE_ENABLED_DEFAULT,
    );

    const [elevationValues, setElevationValues] = usePersisted(
        "elevationValues",
        GREYLINE_ELEVATION_VALUES_DEFAULT,
    );

    const [showGridOverlay, setShowGridOverlay] = usePersisted(
        "showGridOverlay",
        GRID_OVERLAY_ENABLED_DEFAULT,
    );

    //which grid the overlay draws (see GridType). A saved value that isn't a
    //type we know (edited, or from another version) falls back to the default
    const [savedGridType, setGridType] = usePersisted(
        "gridType",
        GRID_TYPE_DEFAULT,
    );
    const gridType = GridType.cases.includes(savedGridType)
        ? savedGridType
        : GRID_TYPE_DEFAULT;

    //whether the grid squares or zones with a QSO are filled in
    const [fillWorkedGrid, setFillWorkedGrid] = usePersisted(
        "fillWorkedGrid",
        GRID_FILL_ENABLED_DEFAULT,
    );

    const [demoMode, setDemoMode] = usePersisted(
        "demoMode",
        DEMO_MODE_ENABLED_DEFAULT,
    );

    //master switch for the distance rings, plus one for each kind of ring
    const [showDistanceOverlay, setShowDistanceOverlayValue] = usePersisted(
        "showDistanceOverlay",
        DISTANCE_OVERLAY_ENABLED_DEFAULT,
    );

    const [showDistanceRings, setShowDistanceRings] = usePersisted(
        "showDistanceRings",
        DISTANCE_RINGS_ENABLED_DEFAULT,
    );

    const [showMaxDistance, setShowMaxDistance] = usePersisted(
        "showMaxDistance",
        DISPLAY_MAX_DISTANCE_DEFAULT,
    );

    //turning grey line on with every twilight band off would draw nothing, so
    //it brings back the default bands. The switch is never disabled
    const setShowGreyline = useCallback(
        (on) => {
            setShowGreylineValue(on);
            if (on && elevationValues.length === 0) {
                setElevationValues(GREYLINE_ELEVATION_VALUES_DEFAULT);
            }
        },
        [setShowGreylineValue, elevationValues, setElevationValues],
    );

    //same for the distance rings, with both kinds of ring off
    const setShowDistanceOverlay = useCallback(
        (on) => {
            setShowDistanceOverlayValue(on);
            if (on && !showDistanceRings && !showMaxDistance) {
                setShowDistanceRings(DISTANCE_RINGS_ENABLED_DEFAULT);
                setShowMaxDistance(DISPLAY_MAX_DISTANCE_DEFAULT);
            }
        },
        [
            setShowDistanceOverlayValue,
            showDistanceRings,
            showMaxDistance,
            setShowDistanceRings,
            setShowMaxDistance,
        ],
    );

    //desktop only: use the bundled offline map instead of the hosted one
    const [offlineMap, setOfflineMap] = usePersisted(
        "offlineMap",
        OFFLINE_MAP_ENABLED_DEFAULT,
    );

    //desktop only: a sound for a CQ from a new grid (see CqAlertLayer)
    const [cqAlert, setCqAlert] = usePersisted(
        "cqAlert",
        CQ_ALERT_ENABLED_DEFAULT,
    );

    //skip QSOs in modes the app doesn't know when importing a log
    const [importKnownModesOnly, setImportKnownModesOnly] = usePersisted(
        "importKnownModesOnly",
        IMPORT_KNOWN_MODES_ONLY_DEFAULT,
    );

    const settings = useMemo(
        () => ({
            timeMode,
            grid,
            callsign,
            wsjtxEnabled,
            wsjtxAddress,
            wsjtxPort,
            wsjtxLogQsos,
            unitType,
            displayMode,
            showGreyline,
            showGridOverlay,
            gridType,
            fillWorkedGrid,
            showDistanceOverlay,
            showDistanceRings,
            demoMode,
            showMaxDistance,
            elevationValues,
            importKnownModesOnly,
            offlineMap,
            cqAlert,
        }),
        [
            timeMode,
            grid,
            callsign,
            wsjtxEnabled,
            wsjtxAddress,
            wsjtxPort,
            wsjtxLogQsos,
            unitType,
            displayMode,
            showGreyline,
            showGridOverlay,
            gridType,
            fillWorkedGrid,
            showDistanceOverlay,
            showDistanceRings,
            demoMode,
            showMaxDistance,
            elevationValues,
            importKnownModesOnly,
            offlineMap,
            cqAlert,
        ],
    );

    const value = useMemo(
        () => ({
            settings,
            setCallsign,
            setGrid,
            setWsjtxEnabled,
            setWsjtxAddress,
            setWsjtxPort,
            setWsjtxLogQsos,
            setUnitType,
            setTimeMode,
            setDisplayMode,
            setShowGreyline,
            setShowGridOverlay,
            setGridType,
            setFillWorkedGrid,
            setShowDistanceOverlay,
            setShowDistanceRings,
            setShowMaxDistance,
            setElevationValues,
            setDemoMode,
            setImportKnownModesOnly,
            setOfflineMap,
            setCqAlert,
        }),
        [
            settings,
            setCallsign,
            setGrid,
            setWsjtxEnabled,
            setWsjtxAddress,
            setWsjtxPort,
            setWsjtxLogQsos,
            setUnitType,
            setTimeMode,
            setDisplayMode,
            setShowGreyline,
            setShowGridOverlay,
            setGridType,
            setFillWorkedGrid,
            setShowDistanceOverlay,
            setShowDistanceRings,
            setShowMaxDistance,
            setElevationValues,
            setDemoMode,
            setImportKnownModesOnly,
            setOfflineMap,
            setCqAlert,
        ],
    );

    return (
        <SettingsContext.Provider value={value}>
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
