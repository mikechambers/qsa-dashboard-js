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

//the map marker for a QSO: a diamond, so it can't be mistaken for a spot's
//dot or a station's pin. Colored by the report we sent (how we heard them), on
//the same scale as spots and RX pins. Drawn once, like the RX pins (see
//rxSpotIcons)
import { SignalColor } from "@/enums/SignalColor";
import { QsoMark } from "@/enums/QsoMark";
import { QSO_NO_REPORT_COLOR } from "./config";

//the square before it is turned, and the white outline around it
const QSO_ICON_SIZE = 11;
const OUTLINE = 2;
//draw larger than shown, so it stays sharp
const PIXEL_RATIO = 3;

//the SignalColor name for a QSO's report, or undefined without one (SSB and
//CW logs have RST, not dB)
export const getQsoSignal = (snr) =>
    snr === undefined ? undefined : SignalColor.getNameForSNR(snr);

export const getQsoColor = (signal) =>
    signal ? SignalColor.getColor(signal) : QSO_NO_REPORT_COLOR;

//signal is from getQsoSignal. mark is the QsoMark in the middle (see
//getQsoMark), or undefined for none: a white dot for a QSO logged this
//session, or a white + for one in a new square or zone
export const getQsoIconId = (signal, mark) =>
    (signal ? `qso-marker-${signal}` : "qso-marker") + (mark ? `-${mark}` : "");

const drawIcon = (signal, mark) => {
    //the turned square's corners reach out to its diagonal
    const full = Math.ceil((QSO_ICON_SIZE + OUTLINE * 2) * Math.SQRT2);
    const canvas = document.createElement("canvas");
    canvas.width = full * PIXEL_RATIO;
    canvas.height = full * PIXEL_RATIO;

    const ctx = canvas.getContext("2d");
    ctx.scale(PIXEL_RATIO, PIXEL_RATIO);
    ctx.translate(full / 2, full / 2);
    ctx.rotate(Math.PI / 4);

    const half = QSO_ICON_SIZE / 2;
    const square = new Path2D();
    square.roundRect(-half, -half, QSO_ICON_SIZE, QSO_ICON_SIZE, 2);

    ctx.fillStyle = getQsoColor(signal);
    ctx.fill(square);
    ctx.strokeStyle = "white";
    ctx.lineWidth = OUTLINE;
    ctx.lineJoin = "round";
    ctx.stroke(square);

    if (mark === QsoMark.SESSION) {
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
    } else if (mark === QsoMark.NEW_REGION) {
        //upright, not turned with the square
        ctx.rotate(-Math.PI / 4);
        const arm = 3;
        ctx.strokeStyle = "white";
        ctx.lineWidth = 1.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-arm, 0);
        ctx.lineTo(arm, 0);
        ctx.moveTo(0, -arm);
        ctx.lineTo(0, arm);
        ctx.stroke();
    }

    return canvas;
};

//one for each signal color and one for no report, each with no mark and
//with each QsoMark
export function addQsoIcons(map) {
    for (const signal of [undefined, ...SignalColor.cases]) {
        for (const mark of [undefined, ...QsoMark.cases]) {
            const canvas = drawIcon(signal, mark);

            map.addImage(
                getQsoIconId(signal, mark),
                canvas
                    .getContext("2d")
                    .getImageData(0, 0, canvas.width, canvas.height),
                { pixelRatio: PIXEL_RATIO },
            );
        }
    }
}
