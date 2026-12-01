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

//builds the Maidenhead grid overlay: lines and labels for part of the map.
//Pure functions, so the map hook only has to pass in bounds

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWX";

//size of a cell in degrees, [lon, lat], by grid length. Each level splits the
//one above it: fields 18 x 18, squares 10 x 10, subsquares 24 x 24
export const GRID_CELL_SIZE = {
    2: [20, 10],
    4: [2, 1],
    6: [1 / 12, 1 / 24],
};

//the grid name of the cell around a point. lon can be outside -180 to 180
//(as it is past the antimeridian on the map), it is wrapped
export function getGridName(lon, lat, length) {
    //distance from the south west corner of the grid, in degrees
    const x = (((lon + 180) % 360) + 360) % 360;
    const y = Math.min(Math.max(lat + 90, 0), 180 - 1e-9);

    let name = LETTERS[Math.floor(x / 20)] + LETTERS[Math.floor(y / 10)];

    if (length >= 4) {
        name += Math.floor((x % 20) / 2) + "" + Math.floor(y % 10);
    }

    if (length >= 6) {
        name += (
            LETTERS[Math.floor((x % 2) * 12)] +
            LETTERS[Math.floor((y % 1) * 24)]
        ).toLowerCase();
    }

    return name;
}

//lines and labels covering bounds { west, south, east, north }, at a grid
//length of 2, 4 or 6. Returns { lines, labels } as FeatureCollections.
//
//west / east can be outside -180 to 180, and the lines keep them, so the grid
//lines up past the antimeridian. Labels are left out if there would be more
//than maxLabels of them
export function getGridOverlay(bounds, length, maxLabels = Infinity) {
    const [lonStep, latStep] = GRID_CELL_SIZE[length];

    let { west, east } = bounds;
    //no point drawing the world more than once
    if (east - west >= 360) {
        west = -180;
        east = 180;
    }
    const south = Math.max(bounds.south, -90);
    const north = Math.min(bounds.north, 90);

    //cell indexes, so steps like 1/12 don't add up rounding errors
    const firstCol = Math.floor(west / lonStep);
    const lastCol = Math.ceil(east / lonStep);
    const firstRow = Math.floor((south + 90) / latStep);
    const lastRow = Math.ceil((north + 90) / latStep);

    const line = (coordinates) => ({
        type: "Feature",
        geometry: { type: "LineString", coordinates },
        properties: {},
    });

    const lines = [];

    //meridians. On the map's projection a two point line is enough
    for (let col = firstCol; col <= lastCol; col++) {
        const lon = col * lonStep;
        lines.push(
            line([
                [lon, south],
                [lon, north],
            ]),
        );
    }

    //parallels
    for (let row = firstRow; row <= lastRow; row++) {
        const lat = row * latStep - 90;
        if (lat < -90 || lat > 90) continue;
        lines.push(
            line([
                [firstCol * lonStep, lat],
                [lastCol * lonStep, lat],
            ]),
        );
    }

    const labels = [];
    const cellCount = (lastCol - firstCol) * (lastRow - firstRow);

    if (cellCount <= maxLabels) {
        for (let col = firstCol; col < lastCol; col++) {
            for (let row = firstRow; row < lastRow; row++) {
                //cell centers. Names come from the center, away from the
                //edges, where rounding could put a point in the next cell
                const lon = (col + 0.5) * lonStep;
                const lat = (row + 0.5) * latStep - 90;
                if (lat < -90 || lat > 90) continue;

                labels.push({
                    type: "Feature",
                    geometry: { type: "Point", coordinates: [lon, lat] },
                    properties: { name: getGridName(lon, lat, length) },
                });
            }
        }
    }

    return {
        lines: { type: "FeatureCollection", features: lines },
        labels: { type: "FeatureCollection", features: labels },
    };
}
