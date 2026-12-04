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

import { useCallback } from "react";
import { useMapCapture } from "@/contexts/MapCaptureContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { useSpotData } from "@/contexts/SpotDataContext";
import { NotificationType } from "@/enums/NotificationType";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import { getShareText } from "@/utils/shareCaption";
import {
    canShareImage,
    copyImage,
    getImageFileName,
    saveImage,
    shareImage,
    ShareNeedsClickError,
} from "@/utils/shareImage";

//share, copy or save a picture of the map, with a notification saying how it
//went:
//
//  const { canCapture, canShare, shareMap, copyMap, saveMap } = useMapShare();
//
//Each takes the same options as captureMap: none for the map as it is, or
//{ key, coordinates } for one spot or QSO. shareMap also takes anchor, where
//its button is (see getAnchor), for the mac share sheet to point at. canShare
//is false where there is no share sheet. Call them straight from a click, as
//the clipboard and share sheet need one (see shareImage.js)
export function useMapShare() {
    const { canCapture, captureMap } = useMapCapture();
    const { notify } = useNotifications();
    const { activeCallsign } = useSpotData();

    const failed = useCallback(
        (what, error) => {
            console.error(`Could not ${what} the map image`, error);
            notify({
                type: NotificationType.ERROR,
                title: `Couldn't ${what} the map image`,
                //errors from Rust are plain strings
                message:
                    (typeof error === "string" ? error : error?.message) ||
                    "Something went wrong.",
            });
        },
        [notify],
    );

    const shareMap = useCallback(
        async ({ anchor, ...options } = {}) => {
            let picture;
            try {
                picture = await captureMap(options);
            } catch (error) {
                failed("share", error);
                return;
            }

            const share = () =>
                shareImage(picture.blob, {
                    fileName: getImageFileName(activeCallsign),
                    text: getShareText(picture.caption),
                    title: picture.caption.title,
                    anchor,
                });

            try {
                await share();
            } catch (error) {
                if (!(error instanceof ShareNeedsClickError)) {
                    failed("share", error);
                    return;
                }

                //the picture took too long for the browser, which wants a
                //click right before the share sheet. Ask for one
                notify({
                    title: "Map image ready",
                    message: "Click Share to send it.",
                    keepOpen: true,
                    actions: [
                        {
                            label: "Share",
                            onClick: () =>
                                share().catch((e) => failed("share", e)),
                        },
                    ],
                });
            }
        },
        [captureMap, activeCallsign, notify, failed],
    );

    const copyMap = useCallback(
        async (options) => {
            try {
                //started before the picture is ready, while the click still
                //counts
                await copyImage(captureMap(options).then(({ blob }) => blob));
            } catch (error) {
                failed("copy", error);
                return;
            }
            notify({
                title: "Map image copied",
                message: "Paste it wherever you want to share it.",
            });
        },
        [captureMap, notify, failed],
    );

    const saveMap = useCallback(
        async (options) => {
            let savedAs;
            try {
                const { blob } = await captureMap(options);
                savedAs = await saveImage(
                    blob,
                    getImageFileName(activeCallsign),
                );
            } catch (error) {
                failed("save", error);
                return;
            }

            //cancelled
            if (!savedAs) return;

            notify({
                title:
                    PLATFORM === Platform.DESKTOP
                        ? "Map image saved"
                        : "Map image downloaded",
                message: savedAs,
            });
        },
        [captureMap, activeCallsign, notify, failed],
    );

    return {
        canCapture,
        canShare: canCapture && canShareImage(),
        shareMap,
        copyMap,
        saveMap,
    };
}
