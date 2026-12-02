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

//the teardrop markers for stations WSJT-X is hearing. Drawn once here, and
//used both on the map and in the map buttons
import { SignalColor } from "@/enums/SignalColor";
import { SpotType } from "@/enums/SpotType";
import { SPOT_TYPE_COLORS } from "./config";

export const ICON_WIDTH = 24;
export const ICON_HEIGHT = 30;
//space under the tip, for the white outline
export const ICON_PADDING = 2;
//draw larger than shown, so they stay sharp
const PIXEL_RATIO = 3;

//tip at 0,0
const TEARDROP =
    "M0 0C-5 -7 -10 -11 -10 -17A10 10 0 1 1 10 -17C10 -11 5 -7 0 0Z";

//RX stations are colored by how strong their signal is, on the same scale
//as spots. Returns the SignalColor name, or undefined for other types
export const getRxSpotSignal = (type, snr) =>
    type === SpotType.RX ? SignalColor.getNameForSNR(snr) : undefined;

//signal is from getRxSpotSignal. Without one, it is the color of the type
export const getRxSpotColor = (type, signal) =>
    signal ? SignalColor.getColor(signal) : SPOT_TYPE_COLORS[type];

//dx is from isCqDx. newGrid marks a CQ from a grid not in the log, which
//wins over DX
export const getRxSpotIconId = (type, signal, dx, newGrid) => {
    const variant = newGrid ? "NEW" : dx ? "DX" : signal;
    return variant ? `rx-spot-${type}-${variant}` : `rx-spot-${type}`;
};

const drawIcon = (type, signal, dx, newGrid) => {
    const canvas = document.createElement("canvas");
    canvas.width = ICON_WIDTH * PIXEL_RATIO;
    canvas.height = ICON_HEIGHT * PIXEL_RATIO;

    const ctx = canvas.getContext("2d");
    ctx.scale(PIXEL_RATIO, PIXEL_RATIO);
    ctx.translate(ICON_WIDTH / 2, ICON_HEIGHT - ICON_PADDING);

    const teardrop = new Path2D(TEARDROP);
    ctx.fillStyle = getRxSpotColor(type, signal);
    ctx.fill(teardrop);
    ctx.strokeStyle = "white";
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.stroke(teardrop);

    ctx.fillStyle = "white";
    if (type === SpotType.CQ && newGrid) {
        //a + in place of the CQ text
        ctx.strokeStyle = "white";
        ctx.lineWidth = 2.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-4.5, -17);
        ctx.lineTo(4.5, -17);
        ctx.moveTo(0, -21.5);
        ctx.lineTo(0, -12.5);
        ctx.stroke();
    } else if (type === SpotType.CQ) {
        ctx.font = "bold 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(dx ? "DX" : "CQ", 0, -16.5);
    } else {
        ctx.beginPath();
        ctx.arc(0, -17, 3.5, 0, Math.PI * 2);
        ctx.fill();
    }

    return canvas;
};

export const getRxSpotIconURL = (type, signal, dx, newGrid) =>
    drawIcon(type, signal, dx, newGrid).toDataURL();

export function addRxSpotIcons(map) {
    const icons = [
        [SpotType.CQ],
        [SpotType.CQ, undefined, true],
        [SpotType.CQ, undefined, false, true],
        ...SignalColor.cases.map((signal) => [SpotType.RX, signal]),
    ];

    for (const [type, signal, dx, newGrid] of icons) {
        const canvas = drawIcon(type, signal, dx, newGrid);

        map.addImage(
            getRxSpotIconId(type, signal, dx, newGrid),
            canvas
                .getContext("2d")
                .getImageData(0, 0, canvas.width, canvas.height),
            { pixelRatio: PIXEL_RATIO },
        );
    }
}
