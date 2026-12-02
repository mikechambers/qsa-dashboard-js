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

//turns a TopoJSON topology (https://github.com/topojson/topojson-specification)
//into GeoJSON. Only what the zone files use (scripts/make-zones.mjs):
//quantized, delta encoded arcs and Polygon geometries

//an arc's points, in degrees. Each point is stored as the step from the one
//before
const decodeArc = (arc, [sx, sy], [tx, ty]) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => {
        x += dx;
        y += dy;
        return [x * sx + tx, y * sy + ty];
    });
};

//a ring from its arcs. ~index means the arc the other way round, and each arc
//after the first starts on the point the one before ended on
const decodeRing = (arcRefs, arcs) =>
    arcRefs.flatMap((ref, i) => {
        const points = ref < 0 ? [...arcs[~ref]].reverse() : arcs[ref];
        return i === 0 ? points : points.slice(1);
    });

//every arc as a line, once each. For drawing borders: a border shared by two
//polygons is one arc, so it isn't drawn twice
export function topologyToLines(topology) {
    const { scale, translate } = topology.transform;

    return {
        type: "FeatureCollection",
        features: [
            {
                type: "Feature",
                properties: {},
                geometry: {
                    type: "MultiLineString",
                    coordinates: topology.arcs.map((arc) =>
                        decodeArc(arc, scale, translate),
                    ),
                },
            },
        ],
    };
}

//a FeatureCollection of the polygons in one of the topology's objects
export function topologyToGeoJSON(topology, objectName) {
    const { scale, translate } = topology.transform;
    const arcs = topology.arcs.map((arc) => decodeArc(arc, scale, translate));

    return {
        type: "FeatureCollection",
        features: topology.objects[objectName].geometries.map((geometry) => ({
            type: "Feature",
            properties: geometry.properties,
            geometry: {
                type: "Polygon",
                coordinates: geometry.arcs.map((ring) =>
                    decodeRing(ring, arcs),
                ),
            },
        })),
    };
}
