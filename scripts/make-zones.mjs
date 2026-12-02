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

//writes src/data/cqZones.json and src/data/ituZones.json, the CQ and ITU zone
//borders for the map's grid overlay, from HB9HIL's hamradio-zones-geojson
//(MIT, https://github.com/HB9HIL/hamradio-zones-geojson).
//
//The source is too detailed for a map overlay (2.8 MB for CQ), so it is
//simplified and saved as TopoJSON (https://github.com/topojson/topojson-specification):
//each border shared by two zones is stored once, as whole number steps from
//the point before. The app turns it back into GeoJSON (utils/topology.js).
//
//Only needs running if the source changes: npm run zones
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

//pinned, so the output only changes when this does
const SOURCE_COMMIT = "091b813f35c899af194d028d3841fc10b16fbd45";
const SOURCE_URL = `https://raw.githubusercontent.com/HB9HIL/hamradio-zones-geojson/${SOURCE_COMMIT}`;

//how far a simplified border may stray from the original, in degrees. 0.05 is
//about 5 km, which can't be seen at the zooms zones are useful at
const TOLERANCE = 0.05;
//size of one coordinate step, in degrees (about 100 m)
const PRECISION = 0.001;

const ZONES = [
    {
        file: "cqzones.geojson",
        out: "src/data/cqZones.json",
        number: "cq_zone_number",
        label: "cq_zone_name_loc",
    },
    {
        file: "ituzones.geojson",
        out: "src/data/ituZones.json",
        number: "itu_zone_number",
        label: "itu_zone_name_loc",
    },
];

//a point's identity. Zones that cross the 180 line use longitudes past 180,
//so the same point can be written 360 degrees apart in two zones
const pointKey = ([x, y]) =>
    `${(((((x + 180) % 360) + 360) % 360) - 180).toFixed(6)},${y.toFixed(6)}`;

//Douglas-Peucker: the indices of the points to keep
const simplifyLine = (points, tolerance) => {
    const keep = new Set([0, points.length - 1]);
    const stack = [[0, points.length - 1]];

    while (stack.length) {
        const [a, b] = stack.pop();
        const [x1, y1] = points[a];
        const [x2, y2] = points[b];
        const dx = x2 - x1;
        const dy = y2 - y1;
        const length2 = dx * dx + dy * dy;

        let furthest = 0;
        let index = -1;
        for (let i = a + 1; i < b; i++) {
            const [x, y] = points[i];
            const t =
                length2 === 0
                    ? 0
                    : Math.max(
                          0,
                          Math.min(
                              1,
                              ((x - x1) * dx + (y - y1) * dy) / length2,
                          ),
                      );
            const distance2 = (x - x1 - t * dx) ** 2 + (y - y1 - t * dy) ** 2;
            if (distance2 > furthest) {
                furthest = distance2;
                index = i;
            }
        }

        if (index !== -1 && furthest > tolerance * tolerance) {
            keep.add(index);
            stack.push([a, index], [index, b]);
        }
    }

    return [...keep].sort((a, b) => a - b);
};

//a ring's points without the closing one. A few rings in the source (the
//polar ITU zones) aren't closed, so it's only dropped if it repeats the first
const openRing = (ring) => {
    const [fx, fy] = ring[0];
    const [lx, ly] = ring.at(-1);
    return fx === lx && fy === ly ? ring.slice(0, -1) : ring;
};

const sameSet = (a, b) => a.size === b.size && [...a].every((v) => b.has(v));

//splits each zone's outline into borders, where the zone on the other side
//changes, and simplifies each border once, so both zones that share it get the
//same points and nothing opens up between them
const simplifyZones = (features, numberKey) => {
    const owners = new Map();
    for (const feature of features) {
        const zone = feature.properties[numberKey];
        for (const ring of feature.geometry.coordinates) {
            for (const point of openRing(ring)) {
                const key = pointKey(point);
                if (!owners.has(key)) owners.set(key, new Set());
                owners.get(key).add(zone);
            }
        }
    }

    //the kept indices for each border, by its points in one direction
    const simplified = new Map();
    const simplifyBorder = (border) => {
        const keys = border.map(pointKey).join(" ");
        const reversed = border.map(pointKey).reverse().join(" ");
        if (simplified.has(reversed)) {
            const last = border.length - 1;
            return simplified
                .get(reversed)
                .map((i) => border[last - i])
                .reverse();
        }
        if (!simplified.has(keys)) {
            simplified.set(keys, simplifyLine(border, TOLERANCE));
        }
        return simplified.get(keys).map((i) => border[i]);
    };

    return features.map((feature) =>
        feature.geometry.coordinates.map((ring) => {
            const points = openRing(ring);
            const n = points.length;
            const zonesAt = points.map((p) => owners.get(pointKey(p)));

            //where three zones meet, or the zone on the other side changes
            let joins = [];
            for (let i = 0; i < n; i++) {
                const here = zonesAt[i];
                if (
                    here.size > 2 ||
                    !sameSet(here, zonesAt[(i - 1 + n) % n]) ||
                    !sameSet(here, zonesAt[(i + 1) % n])
                ) {
                    joins.push(i);
                }
            }
            if (joins.length < 2) joins = [0, Math.floor(n / 2)];

            //start the ring at a join, so it is whole borders end to end
            const start = joins[0];
            const rotated = [...points.slice(start), ...points.slice(0, start)];
            rotated.push(rotated[0]);
            const ends = [...joins.map((j) => (j - start + n) % n), n];

            //a list of borders, each sharing its first point with the end of
            //the one before
            const borders = [];
            for (let i = 0; i < ends.length - 1; i++) {
                borders.push(
                    simplifyBorder(rotated.slice(ends[i], ends[i + 1] + 1)),
                );
            }
            return borders;
        }),
    );
};

//turns the zones' borders into a TopoJSON topology: quantized, delta encoded,
//with each border stored once (used the other way round as ~index)
const toTopology = (features, zoneBorders, { number, label }) => {
    //zones, rings, borders, points
    const all = zoneBorders.flat(3);
    const minX = Math.min(...all.map((p) => p[0]));
    const minY = Math.min(...all.map((p) => p[1]));
    const quantize = ([x, y]) => [
        Math.round((x - minX) / PRECISION),
        Math.round((y - minY) / PRECISION),
    ];

    const arcs = [];
    const arcIndex = new Map();
    const addArc = (border) => {
        //drop points that land on the same step as the one before
        const points = border.map(quantize).filter((p, i, list) => {
            if (i === 0 || i === list.length - 1) return true;
            const [px, py] = list[i - 1];
            return p[0] !== px || p[1] !== py;
        });

        const key = points.join(" ");
        if (arcIndex.has(key)) return arcIndex.get(key);
        const reversed = [...points].reverse().join(" ");
        if (arcIndex.has(reversed)) return ~arcIndex.get(reversed);

        arcIndex.set(key, arcs.length);
        let [lastX, lastY] = [0, 0];
        arcs.push(
            points.map(([x, y]) => {
                const step = [x - lastX, y - lastY];
                [lastX, lastY] = [x, y];
                return step;
            }),
        );
        return arcs.length - 1;
    };

    const geometries = features.map((feature, i) => {
        //the source writes the label point as [lat, lon]
        const [lat, lon] = feature.properties[label];
        return {
            type: "Polygon",
            arcs: zoneBorders[i].map((ring) => ring.map(addArc)),
            properties: { zone: feature.properties[number], label: [lon, lat] },
        };
    });

    return {
        type: "Topology",
        transform: { scale: [PRECISION, PRECISION], translate: [minX, minY] },
        objects: { zones: { type: "GeometryCollection", geometries } },
        arcs,
    };
};

for (const zones of ZONES) {
    const response = await fetch(`${SOURCE_URL}/${zones.file}`);
    if (!response.ok) {
        throw new Error(`Could not download ${zones.file}: ${response.status}`);
    }
    const { features } = await response.json();

    const borders = simplifyZones(features, zones.number);
    const topology = toTopology(features, borders, zones);
    const json = JSON.stringify(topology);
    writeFileSync(join(ROOT, zones.out), json);

    const before = features
        .flatMap((f) => f.geometry.coordinates)
        .reduce((sum, ring) => sum + ring.length, 0);
    const after = topology.arcs.reduce((sum, arc) => sum + arc.length, 0);
    console.log(
        `${zones.out}: ${features.length} zones, ${before} points -> ${after}, ${(json.length / 1024).toFixed(0)} KB`,
    );
}
