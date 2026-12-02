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

import { describe, expect, it, vi } from "vitest";
import { LAYER_ORDER } from "@/screens/dashboard/map/config";
import { addOrderedLayer } from "@/screens/dashboard/map/layerOrder";
import { addMapLayers } from "@/screens/dashboard/map/mapLayers";

//the icons are drawn on a canvas, which isn't available here
vi.mock("@/screens/dashboard/map/rxSpotIcons", () => ({
    addRxSpotIcons: () => {},
    ICON_PADDING: 0,
}));
vi.mock("@/screens/dashboard/map/qsoIcon", () => ({
    addQsoIcons: () => {},
}));

//just enough of a MapLibre map to see the order layers end up in
const fakeMap = () => {
    const layers = [];
    return {
        layers,
        addSource: () => {},
        getLayer: (id) => layers.find((l) => l.id === id),
        addLayer: (layer, beforeId) => {
            const i = beforeId
                ? layers.findIndex((l) => l.id === beforeId)
                : -1;
            layers.splice(i === -1 ? layers.length : i, 0, layer);
        },
    };
};

describe("addOrderedLayer", () => {
    it("puts layers in LAYER_ORDER whatever order they are added in", () => {
        const map = fakeMap();
        const shuffled = [...LAYER_ORDER].reverse();
        [shuffled[0], shuffled[5]] = [shuffled[5], shuffled[0]];

        shuffled.forEach((id) => addOrderedLayer(map, { id }));

        expect(map.layers.map((l) => l.id)).toEqual(LAYER_ORDER);
    });

    it("refuses a layer that isn't in LAYER_ORDER", () => {
        expect(() => addOrderedLayer(fakeMap(), { id: "NOPE" })).toThrow(
            /NOPE/,
        );
    });
});

describe("addMapLayers", () => {
    it("adds every layer in LAYER_ORDER, in that order", () => {
        const map = fakeMap();
        addMapLayers(map, "LIGHT");

        expect(map.layers.map((l) => l.id)).toEqual(LAYER_ORDER);
    });
});
