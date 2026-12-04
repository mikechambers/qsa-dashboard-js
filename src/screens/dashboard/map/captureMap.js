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

import { domToBlob } from "modern-screenshot";
import { SHARE_IMAGE_SCALE, SHARE_WAIT_TIMEOUT_MS } from "@/consts/config";

//Takes a picture of the map and everything drawn over it (markers, card,
//keys) as a PNG blob.
//
//The map is WebGL, and the browser clears its drawing after each frame, so it
//can't be read later the way the rest of the page is copied. Instead a frame is
//read the moment it has been drawn, and shown as an image over the map while
//the page is copied. It looks the same, so nothing changes on screen.
//
//Anything with a data-share-hide attribute (map buttons and the like) is left
//out of the picture, but keeps its space. Anything with data-share-only (the
//caption) is hidden on screen, and only shown in the picture. The map's own
//attribution is left out, as the caption carries it (see getMapAttribution).

//attribute that keeps an element out of the picture
const SHARE_HIDE = "data-share-hide";
//attribute for what is only in the picture
const SHARE_ONLY = "data-share-only";

//a promise that gives up waiting after SHARE_WAIT_TIMEOUT_MS
const withTimeout = (promise) =>
    Promise.race([
        promise,
        new Promise((resolve) => setTimeout(resolve, SHARE_WAIT_TIMEOUT_MS)),
    ]);

//wait until the map has nothing left to load or draw
const whenIdle = (map) =>
    new Promise((resolve) => {
        if (map.loaded() && !map.isMoving()) resolve();
        else map.once("idle", resolve);
    });

//wait for animations still playing (like a marker popping in). Ones that
//never end, like the home marker's pulse, are skipped
const whenAnimationsDone = (element) =>
    Promise.all(
        element
            .getAnimations({ subtree: true })
            .filter((a) => a.effect?.getTiming().iterations !== Infinity)
            .map((a) => a.finished.catch(() => {})),
    );

//draw a new frame, and read it while it is still there
const readFrame = (map) =>
    new Promise((resolve, reject) => {
        map.once("render", () => {
            try {
                resolve(map.getCanvas().toDataURL("image/png"));
            } catch (e) {
                reject(e);
            }
        });
        map.triggerRepaint();
    });

//map: the maplibre map. element: what to take a picture of, which holds the
//map and everything over it
//the map's credit line (its attribution control's text), for a picture that
//shows it somewhere else
export const getMapAttribution = (map) =>
    map
        .getContainer()
        .querySelector(".maplibregl-ctrl-attrib-inner")
        ?.textContent.trim();

export async function captureMap(
    map,
    element,
    { scale = SHARE_IMAGE_SCALE } = {},
) {
    const canvas = map.getCanvas();
    const oldPixelRatio = map.getPixelRatio();

    let frame;

    try {
        //draw the map at the picture's resolution, so it is as sharp as the
        //rest
        if (oldPixelRatio < scale) map.setPixelRatio(scale);

        await withTimeout(whenIdle(map));
        await withTimeout(whenAnimationsDone(element));
        const url = await readFrame(map);

        frame = document.createElement("img");
        frame.src = url;
        await frame.decode();
        //over the canvas, the same size
        Object.assign(frame.style, {
            position: "absolute",
            left: "0",
            top: "0",
            width: canvas.style.width,
            height: canvas.style.height,
        });
        canvas.after(frame);

        return await domToBlob(element, {
            scale,
            //the canvas is shown by the frame over it
            filter: (node) => node !== canvas,
            onCloneEachNode: (cloned) => {
                if (!(cloned instanceof Element)) return;

                //hidden, but keeping its space so nothing moves
                if (cloned.hasAttribute(SHARE_HIDE)) {
                    cloned.style.visibility = "hidden";
                }
                //only in the picture
                if (cloned.hasAttribute(SHARE_ONLY)) {
                    cloned.style.display = "block";
                }
                //the caption carries the map's credit line instead
                if (cloned.classList.contains("maplibregl-ctrl-attrib")) {
                    cloned.style.display = "none";
                }
                //the picture shows things at rest
                cloned.style.animation = "none";
                cloned.style.transition = "none";
            },
        });
    } finally {
        frame?.remove();
        if (map.getPixelRatio() !== oldPixelRatio)
            map.setPixelRatio(oldPixelRatio);
    }
}
