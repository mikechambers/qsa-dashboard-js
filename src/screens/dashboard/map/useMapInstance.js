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

import { useCallback, useEffect, useState } from "react";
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
export function useMapInstance(containerRef, { getStyle, center, zoom }) {
    const [map, setMap] = useState(null);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [tilesFailed, setTilesFailed] = useState(false);
    //bumped to make a new map
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let m;
        let cancelled = false;
        let timer;

        const fail = (reason, error) => {
            if (cancelled) return;
            console.error(reason, error);
            setFailed(true);
        };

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

                //the base map's sources, known once its style has loaded.
                //Ours are added after that
                let baseSources;
                m.on("style.load", () => {
                    baseSources ??= new Set(Object.keys(m.getStyle().sources));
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
                    if (!baseSources) {
                        fail("Could not load the map style", event.error);
                    } else if (baseSources.has(event.sourceId)) {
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
        };
    }, [attempt]);

    const retry = useCallback(() => setAttempt((a) => a + 1), []);

    return { map, ready, failed, tilesFailed, retry };
}
