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
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { flushSync } from "react-dom";
import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

import { IconCurrentLocation, IconMapOff } from "@tabler/icons-react";
import { ActionIcon, Button, EmptyState, Stack } from "@mantine/core";
import { useNotifications } from "@/contexts/NotificationContext";
import { NotificationType } from "@/enums/NotificationType";
import { useSettings } from "@/contexts/SettingsContext";
import { useAppState } from "@/contexts/AppStateContext";
import { SpotType } from "@/enums/SpotType";
import { useShownTypes, useTypeFilter } from "@/hooks/useTypeFilter";
import { SNRKey } from "./SNRKey";
import { MapControls } from "./MapControls";

import { DEFAULT_ZOOM, HOME_ZOOM, getLabelFont } from "./config";
import { getMapStyle, isOfflineMap } from "./mapStyle";

import { useMapInstance } from "./useMapInstance";
import { useHomeMarker } from "./useHomeMarker";
import { useSpotLayer } from "./useSpotLayer";
import { SpotPopup } from "./SpotPopup";
import { RxSpotLayer } from "./RxSpotLayer";
import { RxRangeLayer } from "./RxRangeLayer";
import { SelectionLayer } from "./SelectionLayer";
import { CqAlertLayer } from "./CqAlertLayer";
import { useMapPointer } from "./useMapPointer";
import { fitPath } from "./mapView";
import { getTxSpotCall } from "@/utils/selection";
import { MapLineKey } from "./MapLineKey";

import { addMapLayers } from "./mapLayers";
import { useGreyline } from "./useGreyline";
import { useGridOverlay } from "./useGridOverlay";
import { useZoneOverlay } from "./useZoneOverlay";
import { GridType } from "@/enums/GridType";
import { useQsoGridLayer } from "./useQsoGridLayer";
import { useQsoLayer } from "./useQsoLayer";

import { useSelectedSpot } from "@/contexts/SelectedSpotContext";
import { useDistanceBands } from "./useDistanceBands";
import { useSpotData } from "@/contexts/SpotDataContext";
import { useRegisterMap } from "@/contexts/MapCaptureContext";
import { captureMap, getMapAttribution } from "./captureMap";
import { ShareBanner } from "./ShareBanner";
import { ShareMenu } from "./ShareMenu";
import { useShareCaption } from "./useShareCaption";
import { SPOT_LAYER } from "./config";

//setup work for map library to do stuff on another threads
setWorkerUrl(workerUrl);

export const SpotMap = ({ spots, location }) => {
    const { settings } = useSettings();
    const { appState, setShowSpotDetail } = useAppState();
    const {
        selectedKey,
        selectedSpot,
        pinned,
        hover,
        pin,
        unpin,
        focusRequest,
    } = useSelectedSpot();
    const { furthestTxSpot } = useSpotData();
    const txShown = useShownTypes().show[SpotType.TX];
    const { shownQsos } = useTypeFilter();

    const mapContainer = useRef(null);
    //the map and everything over it, which is what a picture of it shows
    const shareArea = useRef(null);

    const startCoordinates = location?.coordinates ?? [-122.38, 37.58];

    //desktop can use the bundled offline map (a setting). It's only read when
    //the map is made, which happens again when you come back from Settings
    const offlineMap = isOfflineMap(settings);

    //initialize map. Switching style based on light / dark mode
    const { map, ready, styleId, failed, tilesFailed, retry } = useMapInstance(
        mapContainer,
        {
            getStyle: () => getMapStyle(settings.displayMode, offlineMap),
            //a change loads the new style into the map
            styleKey: `${settings.displayMode}|${offlineMap}`,
            center: startCoordinates,
            zoom: DEFAULT_ZOOM,
        },
    );

    //the map still works without its background, so this is only a notice.
    //Once for each map, as every tile that fails says so
    const { notify } = useNotifications();
    useEffect(() => {
        if (!tilesFailed) return;

        notify({
            id: "map-tiles",
            type: NotificationType.WARNING,
            title: "Map tiles couldn't load",
            message: offlineMap
                ? "The map files may be missing. Try reinstalling the app."
                : "Check your internet connection.",
        });
    }, [tilesFailed, notify, offlineMap]);

    //the styleId our layers were added to (see useMapInstance)
    const [layersStyleId, setLayersStyleId] = useState(0);
    //the styleId once our layers are in the loaded style, else 0. Everything
    //that fills them in waits for this, as child components' effects run
    //before ours. It's a new number after each style swap, so they all fill
    //the new layers in
    const layersReady =
        styleId !== 0 && layersStyleId === styleId ? styleId : 0;

    //setup home marker
    useHomeMarker(map, location);

    //add all the layers once the map has loaded, and again after each style
    //swap (such as light / dark mode), which removes them
    useEffect(() => {
        if (!ready || !styleId) return;

        addMapLayers(map, settings.displayMode, getLabelFont(offlineMap));
        setLayersStyleId(styleId);
    }, [ready, styleId]);

    useDistanceBands(
        map,
        layersReady,
        location,
        txShown ? furthestTxSpot?.distance : undefined,
        settings.unitType,
        settings.showDistanceOverlay && settings.showDistanceRings,
        settings.showDistanceOverlay && settings.showMaxDistance,
    );

    //draw items
    useGreyline(map, layersReady, settings);
    //the grid overlay draws one grid, picked in settings: Maidenhead
    //squares, or CQ or ITU zones
    const showMaidenhead =
        settings.showGridOverlay && settings.gridType === GridType.MAIDENHEAD;
    useGridOverlay(map, layersReady, showMaidenhead);
    useZoneOverlay(
        map,
        layersReady,
        settings.showGridOverlay && !showMaidenhead ? settings.gridType : null,
    );
    //worked squares or zones are part of the grid overlay, so only with it on,
    //and if they are to be filled in (a setting)
    useQsoGridLayer(
        map,
        layersReady,
        shownQsos,
        settings.showGridOverlay && settings.fillWorkedGrid
            ? settings.gridType
            : null,
    );
    useQsoLayer(map, layersReady, shownQsos);
    useSpotLayer(map, layersReady, spots);
    useMapPointer(map, layersReady, hover, pin);

    //the Spot toggle and type filter
    useEffect(() => {
        if (!map || !layersReady) return;

        map.setLayoutProperty(
            SPOT_LAYER,
            "visibility",
            txShown ? "visible" : "none",
        );
        //don't leave a hidden spot selected
        if (!txShown && getTxSpotCall(selectedKey) !== undefined) {
            pin(undefined);
        }
    }, [map, layersReady, txShown, pin]);

    //when something is clicked in the table, fit the path from home to it so
    //it (and its popup) is always in view, even if far away.
    useEffect(() => {
        const to = focusRequest?.coordinates;
        if (!map || !ready || !location || !to) return;

        fitPath(map, location.coordinates, to);
    }, [focusRequest]);

    //let the rest of the app take a picture of the map, once it is drawn.
    //The caption is only made while a picture is being taken
    const getCaption = useShareCaption(location?.grid);
    const [share, setShare] = useState();

    //the selection, read when a picture of one spot is taken, so it can be put
    //back afterwards
    const selectionRef = useRef();
    useLayoutEffect(() => {
        selectionRef.current = { key: selectedKey, pinned };
    });

    //with a key, a picture of that spot or QSO: it is selected and the path to
    //it (at coordinates) fitted, then the selection and view are put back
    const capture = useCallback(
        async ({ key, coordinates } = {}) => {
            let restore;
            if (key) {
                const before = selectionRef.current;
                const camera = {
                    center: map.getCenter(),
                    zoom: map.getZoom(),
                    bearing: map.getBearing(),
                    pitch: map.getPitch(),
                };

                flushSync(() => pin(key));
                if (coordinates && location) {
                    fitPath(map, location.coordinates, coordinates, {
                        animate: false,
                    });
                }

                restore = () => {
                    map.jumpTo(camera);
                    pin(before.pinned ? before.key : undefined);
                };
            }

            const caption = getCaption();
            flushSync(() =>
                setShare({
                    banner: caption.banner,
                    attribution: getMapAttribution(map),
                }),
            );
            try {
                const blob = await captureMap(map, shareArea.current);
                return { blob, caption };
            } finally {
                setShare(undefined);
                restore?.();
            }
        },
        [map, getCaption, pin, location],
    );

    //center and zoom on home location
    const centerOnLocation = useCallback(() => {
        if (!map || !location) {
            return;
        }

        map.flyTo({
            center: location.coordinates,
            zoom: HOME_ZOOM,
        });
    }, [map, location]);

    //what the rest of the app can ask the map to do, such as the desktop
    //menu's Center on Home
    const canAct = layersReady !== 0 && !failed;
    const mapActions = useMemo(
        () =>
            canAct ? { capture, centerOnHome: centerOnLocation } : undefined,
        [canAct, capture, centerOnLocation],
    );
    useRegisterMap(mapActions);

    return (
        <div
            ref={shareArea}
            style={{ position: "relative", width: "100%", height: "100%" }}
        >
            <div
                ref={mapContainer}
                style={{ width: "100%", height: "100%", borderRadius: "6px" }}
            />

            <Stack
                gap={6}
                pos="absolute"
                bottom={10}
                left={10}
                style={{ zIndex: 1 }}
                data-share-hide
            >
                <ShareMenu />
                <ActionIcon
                    variant="default"
                    size="lg"
                    aria-label="Center on my location"
                    disabled={!location}
                    onClick={centerOnLocation}
                >
                    <IconCurrentLocation size={18} />
                </ActionIcon>
            </Stack>
            <SpotPopup
                spot={selectedSpot}
                selectedKey={selectedKey}
                onUnpin={pinned ? unpin : undefined}
                open={appState.showSpotDetail}
                onOpenChange={setShowSpotDetail}
            />

            <MapControls />
            <MapLineKey />

            <RxSpotLayer map={map} ready={layersReady} location={location} />
            <RxRangeLayer map={map} ready={layersReady} location={location} />
            <SelectionLayer map={map} ready={layersReady} location={location} />
            <CqAlertLayer map={map} ready={layersReady} />

            <SNRKey selectedSpot={selectedSpot} />

            <ShareBanner
                banner={share?.banner}
                attribution={share?.attribution}
            />

            {failed && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 3,
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        borderRadius: "6px",
                        background: "var(--mantine-color-body)",
                    }}
                >
                    <EmptyState
                        icon={<IconMapOff size={40} stroke={1.5} />}
                        title="The map couldn't load"
                        description={
                            offlineMap
                                ? "Spots are still collected."
                                : "Check your internet connection. Spots are still collected."
                        }
                    >
                        <Button
                            variant="default"
                            size="xs"
                            mt="sm"
                            onClick={retry}
                        >
                            Try again
                        </Button>
                    </EmptyState>
                </div>
            )}
        </div>
    );
};
