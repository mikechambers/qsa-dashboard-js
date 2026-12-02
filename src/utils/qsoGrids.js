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

import { getGridSquare } from "@/utils/radio";

//the grid squares worked, as map shapes. Pure functions, so the map hook only
//has to pass in QSOs

const A = "A".charCodeAt(0);

//the south west corner of a 4 character square, as [lon, lat]
const squareCorner = (grid) => {
    const g = grid.toUpperCase();
    return [
        (g.charCodeAt(0) - A) * 20 - 180 + Number(g[2]) * 2,
        (g.charCodeAt(1) - A) * 10 - 90 + Number(g[3]),
    ];
};

//a FeatureCollection with a polygon for each 4 character square that has a
//QSO in it. Each has properties { grid, count }. QSOs without a grid are
//left out
export function getQsoGridSquares(qsos) {
    const counts = new Map();

    for (const qso of qsos) {
        const grid = getGridSquare(qso.senderLocation?.grid);
        if (!grid) continue;
        counts.set(grid, (counts.get(grid) ?? 0) + 1);
    }

    const features = [...counts].map(([grid, count]) => {
        const [west, south] = squareCorner(grid);
        const east = west + 2;
        const north = south + 1;

        return {
            type: "Feature",
            geometry: {
                type: "Polygon",
                coordinates: [
                    [
                        [west, south],
                        [east, south],
                        [east, north],
                        [west, north],
                        [west, south],
                    ],
                ],
            },
            properties: { grid, count },
        };
    });

    return { type: "FeatureCollection", features };
}
