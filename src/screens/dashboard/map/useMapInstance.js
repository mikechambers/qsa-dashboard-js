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

import { useCallback, useEffect, useRef, useState } from "react";
import { Map } from "maplibre-gl";
import { MAP_LOAD_TIMEOUT_MS } from "@/consts/config";

//initialize map instance, and set ready property once it has loaded.
//getStyle can be async, as the desktop style has to look up local file paths.
//
//failed is true while the map can't be shown: its style couldn't be made or
//downloaded, it couldn't be created (no WebGL), it lost its WebGL context, or
//it didn't load in time. tilesFailed is true once a base map tile couldn't
//load, which leaves the map drawn without its background. retry makes a new
//map
//
//styleKey names the style getStyle returns (such as the theme). When it
//changes, the new style is loaded into the same map, keeping its view and
//markers. Loading a style removes every layer, source and image added to the
//map, so styleId says which style is loaded: a new number each time one
//finishes loading, and 0 while one is on its way. Add your layers again for
//each new styleId, and leave them alone while it's 0
export function useMapInstance(
    containerRef,
    { getStyle, styleKey, center, zoom },
) {
    const [map, setMap] = useState(null);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [tilesFailed, setTilesFailed] = useState(false);
    const [styleId, setStyleId] = useState(0);
    //bumped to make a new map
    const [attempt, setAttempt] = useState(0);

    //the styleKey of the style loaded (or loading) in the map
    const loadedKey = useRef(styleKey);
    //counts loaded styles, across maps, so each gets its own styleId
    const styleCount = useRef(0);
    //the base map's sources, known once its style has loaded. Ours are added
    //after that. Unset while a style is on its way
    const baseSources = useRef(undefined);
    //shows that the map can't be used. Set by the map's effect
    const failRef = useRef(() => {});

    useEffect(() => {
        let m;
        let cancelled = false;
        let timer;

        const fail = (reason, error) => {
            if (cancelled) return;
            console.error(reason, error);
            setFailed(true);
        };
        failRef.current = fail;

        loadedKey.current = styleKey;
        baseSources.current = undefined;

        getStyle()
            .then((style) => {
                //unmounted while we were waiting
                if (cancelled) return;

                //a map that failed to be created can leave its parts behind
                containerRef.current.replaceChildren();

                m = new Map({
                    container: containerRef.current,
                    style,
                    center,
                    zoom,
                });

                //also after each style swap
                m.on("style.load", () => {
                    baseSources.current = new Set(
                        Object.keys(m.getStyle().sources),
                    );
                    styleCount.current += 1;
                    setStyleId(styleCount.current);
                });

                m.on("load", () => {
                    clearTimeout(timer);
                    setFailed(false);
                    setReady(true);
                });

                //listening for errors stops maplibre logging them, so each is
                //logged here
                m.on("error", (event) => {
                    //before the style has loaded, the style itself failed
                    if (!baseSources.current) {
                        fail("Could not load the map style", event.error);
                    } else if (baseSources.current.has(event.sourceId)) {
                        console.error("Could not load map tiles", event.error);
                        setTilesFailed(true);
                    } else {
                        console.error("Map error", event.error);
                    }
                });

                m.on("webglcontextlost", () =>
                    fail("The map lost its WebGL context"),
                );
                m.on("webglcontextrestored", () => setFailed(false));

                timer = setTimeout(
                    () => fail("The map took too long to load"),
                    MAP_LOAD_TIMEOUT_MS,
                );

                setMap(m);
            })
            .catch((e) => fail("Error creating map", e));

        return () => {
            cancelled = true;
            clearTimeout(timer);
            m?.remove();
            setMap(null);
            setReady(false);
            setFailed(false);
            setTilesFailed(false);
            setStyleId(0);
        };
    }, [attempt]);

    //load the new style into the map when styleKey changes. styleId goes to
    //0 first, so nothing touches the layers while they're gone
    useEffect(() => {
        if (!map || !ready || loadedKey.current === styleKey) return;

        if (styleId !== 0) {
            setStyleId(0);
            return;
        }

        loadedKey.current = styleKey;
        let cancelled = false;

        getStyle()
            .then((style) => {
                //changed again, or the map was removed, while we waited
                if (cancelled) return;

                //a style that fails to load now shows as a failed map
                baseSources.current = undefined;
                setTilesFailed(false);
                //diff: false replaces the whole style, so our layers and
                //images are always gone and added back the same way
                map.setStyle(style, { diff: false });
            })
            .catch((e) => failRef.current("Error loading the map style", e));

        return () => {
            cancelled = true;
        };
    }, [map, ready, styleKey, styleId]);

    const retry = useCallback(() => setAttempt((a) => a + 1), []);

    return { map, ready, styleId, failed, tilesFailed, retry };
}
