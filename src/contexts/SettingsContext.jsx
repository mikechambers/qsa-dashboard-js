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

import { createContext, useContext } from "react";
import { useLocalStorage } from "@mantine/hooks";
import { UnitType } from "../enums/UnitType";
import { TimeMode } from "../enums/TimeMode";
import { DisplayMode } from "../enums/DisplayMode";
import { ElevationValue } from "@/lib/twilight";

import {
    CALLSIGN_DEFAULT,
    DEMO_MODE_ENABLED_DEFAULT,
    DISPLAY_MAX_DISTANCE_DEFAULT,
    DISPLAY_MODE_DEFAULT,
    DISTANCE_OVERLAY_ENABLED_DEFAULT,
    DISTANCE_RINGS_ENABLED_DEFAULT,
    GREYLINE_ELEVATION_VALUES_DEFAULT,
    GREYLINE_ENABLED_DEFAULT,
    GRID_DEFAULT,
    TIME_MODE_DEFAULT,
    UNIT_TYPE_DEFAULT,
    WSJTX_ADDRESS_DEFAULT,
    WSJTX_ENABLED_DEFAULT,
    WSJTX_PORT_DEFAULT,
} from "@/consts/settings";
import { getStorageKey } from "@/utils/storage";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
    const [callsign, setCallsign] = useLocalStorage({
        key: getStorageKey("callsign"),
        defaultValue: CALLSIGN_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [grid, setGrid] = useLocalStorage({
        key: getStorageKey("grid"),
        defaultValue: GRID_DEFAULT,
        getInitialValueInEffect: false,
    });

    //the connection to WSJT-X. Desktop only
    const [wsjtxEnabled, setWsjtxEnabled] = useLocalStorage({
        key: getStorageKey("wsjtxEnabled"),
        defaultValue: WSJTX_ENABLED_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [wsjtxAddress, setWsjtxAddress] = useLocalStorage({
        key: getStorageKey("wsjtxAddress"),
        defaultValue: WSJTX_ADDRESS_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [wsjtxPort, setWsjtxPort] = useLocalStorage({
        key: getStorageKey("wsjtxPort"),
        defaultValue: WSJTX_PORT_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [unitType, setUnitType] = useLocalStorage({
        key: getStorageKey("unitType"),
        defaultValue: UNIT_TYPE_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [timeMode, setTimeMode] = useLocalStorage({
        key: getStorageKey("timeMode"),
        defaultValue: TIME_MODE_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [displayMode, setDisplayMode] = useLocalStorage({
        key: getStorageKey("displayMode"),
        defaultValue: DISPLAY_MODE_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [showGreyline, setShowGreyline] = useLocalStorage({
        key: getStorageKey("showGreyline"),
        defaultValue: GREYLINE_ENABLED_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [elevationValues, setElevationValues] = useLocalStorage({
        key: getStorageKey("elevationValues"),
        defaultValue: GREYLINE_ELEVATION_VALUES_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [demoMode, setDemoMode] = useLocalStorage({
        key: getStorageKey("demoMode"),
        defaultValue: DEMO_MODE_ENABLED_DEFAULT,
        getInitialValueInEffect: false,
    });

    //master switch for the distance rings, plus one for each kind of ring
    const [showDistanceOverlay, setShowDistanceOverlay] = useLocalStorage({
        key: getStorageKey("showDistanceOverlay"),
        defaultValue: DISTANCE_OVERLAY_ENABLED_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [showDistanceRings, setShowDistanceRings] = useLocalStorage({
        key: getStorageKey("showDistanceRings"),
        defaultValue: DISTANCE_RINGS_ENABLED_DEFAULT,
        getInitialValueInEffect: false,
    });

    const [showMaxDistance, setShowMaxDistance] = useLocalStorage({
        key: getStorageKey("showMaxDistance"),
        defaultValue: DISPLAY_MAX_DISTANCE_DEFAULT,
        getInitialValueInEffect: false,
    });

    const settings = {
        timeMode,
        grid,
        callsign,
        wsjtxEnabled,
        wsjtxAddress,
        wsjtxPort,
        unitType,
        displayMode,
        showGreyline,
        showDistanceOverlay,
        showDistanceRings,
        demoMode,
        showMaxDistance,
        elevationValues,
    };

    return (
        <SettingsContext.Provider
            value={{
                settings,
                setCallsign,
                setGrid,
                setWsjtxEnabled,
                setWsjtxAddress,
                setWsjtxPort,
                setUnitType,
                setTimeMode,
                setDisplayMode,
                setShowGreyline,
                setShowDistanceOverlay,
                setShowDistanceRings,
                setShowMaxDistance,
                setElevationValues,
                setDemoMode,
            }}
        >
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    return useContext(SettingsContext);
}
