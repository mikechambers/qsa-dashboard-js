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

import { addDistanceLayers } from "./distanceLayers";
import { addGreylineLayers } from "./greylineLayers";
import { addGridLayers, addQsoGridLayer } from "./gridLayers";
import { addZoneLayers } from "./zoneLayers";
import {
    addConnectionLineLayer,
    addConnectionPointLayer,
    addRxSpotLayer,
    addRxSpotLineLayers,
    addSpotLayer,
    addQsoLayer,
} from "./spotLayers";

//adds every source and layer the map draws on, empty, once the map has loaded.
//After this they are only filled in, shown or hidden, never added or removed.
//The draw order is LAYER_ORDER in config.js, not the order they are added here
export function addMapLayers(map, displayMode) {
    addGreylineLayers(map, displayMode);
    addQsoGridLayer(map, displayMode);
    addGridLayers(map, displayMode);
    addZoneLayers(map, displayMode);
    addRxSpotLineLayers(map);
    addDistanceLayers(map, displayMode);
    addQsoLayer(map);
    addSpotLayer(map);
    addConnectionLineLayer(map);
    addConnectionPointLayer(map);
    addRxSpotLayer(map);
}
