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

//every grid square learned this session, from what stations send over the air
//and from PSK Reporter spots. Used to place a station whose latest message had
//no grid. Kept in memory only

import { LocationSource } from "@/enums/LocationSource";
import { gridToLocation } from "./geo";
import { isValidMaidenHeadGrid } from "./radio";

export function createGridStore() {
    const fromMessages = new Map(); //callsign -> grid they sent over the air
    const fromSpots = new Map(); //callsign -> grid on their PSK Reporter spot

    const add = (grids, call, grid) => {
        //spots can have longer grids than we need
        const g = grid?.slice(0, 6);
        if (call && g && isValidMaidenHeadGrid(g)) {
            grids.set(call.toUpperCase(), g);
        }
    };

    return {
        //a grid a station sent in a WSJT-X message
        addFromMessage: (call, grid) => add(fromMessages, call, grid),
        //the grid on a PSK Reporter spot (TX or RX)
        addFromSpot: (call, grid) => add(fromSpots, call, grid),

        //the longer grid from their spots, if it is inside this one, as it
        //says more precisely where they are. Otherwise the grid given
        refine(call, grid) {
            const spotted = fromSpots.get(call?.toUpperCase());
            const inside =
                grid &&
                spotted?.length > grid.length &&
                spotted.toUpperCase().startsWith(grid.toUpperCase());

            return inside ? spotted : grid;
        },

        //{ grid, source } or undefined. What was sent over the air wins, as
        //it is what the station is saying itself
        find(call) {
            const key = call?.toUpperCase();

            if (fromMessages.has(key)) {
                return {
                    grid: fromMessages.get(key),
                    source: LocationSource.HISTORY,
                };
            }
            if (fromSpots.has(key)) {
                return {
                    grid: fromSpots.get(key),
                    source: LocationSource.SPOT,
                };
            }
        },
    };
}

//the one the app uses
export const gridStore = createGridStore();

//a copy of an RX spot with its sender placed at the best grid we know: the
//one in its message, or else one we learned, made more precise if their spots
//have a longer one. Otherwise the same spot
export function withKnownGrid(spot, grids) {
    const known =
        spot.locationSource === LocationSource.MESSAGE
            ? {
                  grid: spot.senderLocation?.grid,
                  source: LocationSource.MESSAGE,
              }
            : grids.find(spot.senderCall);
    if (!known) return spot;

    const grid = grids.refine(spot.senderCall, known.grid);
    if (known.source === LocationSource.MESSAGE && grid === known.grid)
        return spot;

    return spot.with({
        senderLocation: gridToLocation(grid),
        locationSource: known.source,
    });
}
