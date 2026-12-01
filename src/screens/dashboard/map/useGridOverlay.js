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

import { useEffect } from "react";
import { getGridOverlay } from "@/utils/gridOverlay";
import {
    EMPTY_FEATURE_COLLECTION,
    GRID_LABEL_LAYER,
    GRID_LABEL_ZOOM,
    GRID_LINE_LAYER,
    GRID_MAX_LABELS,
    GRID_SQUARE_ZOOM,
    GRID_SUBSQUARE_ZOOM,
} from "./config";
import { isMapAlive } from "./mapView";

//grid length to draw at a zoom level: fields, squares or subsquares
const getGridLength = (zoom) => {
    if (zoom < GRID_SQUARE_ZOOM) return 2;
    if (zoom < GRID_SUBSQUARE_ZOOM) return 4;
    return 6;
};

//draws the Maidenhead grid for what is on screen, and redraws it whenever the
//map stops moving. Only the visible part is built, as at 6 characters the
//whole world would be millions of cells
export function useGridOverlay(map, ready, show) {
    useEffect(() => {
        if (!map || !ready) return;

        const setData = (lines, labels) => {
            map.getSource(GRID_LINE_LAYER)?.setData(lines);
            map.getSource(GRID_LABEL_LAYER)?.setData(labels);
        };

        if (!show) {
            setData(EMPTY_FEATURE_COLLECTION, EMPTY_FEATURE_COLLECTION);
            return;
        }

        const draw = () => {
            const zoom = map.getZoom();
            const length = getGridLength(zoom);
            //TODO: tmp, for tuning the grid zoom levels. Remove
            console.log(
                `grid zoom: ${zoom.toFixed(2)}, length: ${length}, labels: ${zoom >= GRID_LABEL_ZOOM[length]}`,
            );
            const b = map.getBounds();
            //half a screen extra on each side, so panning doesn't show an
            //empty edge before the redraw
            const padLon = (b.getEast() - b.getWest()) / 2;
            const padLat = (b.getNorth() - b.getSouth()) / 2;
            const { lines, labels } = getGridOverlay(
                {
                    west: b.getWest() - padLon,
                    south: b.getSouth() - padLat,
                    east: b.getEast() + padLon,
                    north: b.getNorth() + padLat,
                },
                length,
                //no labels until the cells are big enough for them
                zoom < GRID_LABEL_ZOOM[length] ? 0 : GRID_MAX_LABELS,
            );
            setData(lines, labels);
        };

        draw();
        map.on("moveend", draw);

        return () => {
            if (!isMapAlive(map)) return;
            map.off("moveend", draw);
        };
    }, [map, ready, show]);
}
