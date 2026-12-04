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

//getting a picture of the map (see captureMap) out of the app. Each picks the
//way that works where the app is running:
//
//  web:     the browser's share sheet, clipboard and downloads
//  desktop: Rust commands (see src-tauri/src/share.rs). The share sheet is
//           mac and windows only
//
//The web share sheet and clipboard need a recent click. A picture takes a
//moment, so copyImage takes the picture as a promise, and starts copying
//right away. If sharing finds the click too old, it throws a
//ShareNeedsClickError, and the caller can ask for another click

import { invoke } from "@tauri-apps/api/core";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";

//the share sheet said no, as the click that asked for it was too long ago
export class ShareNeedsClickError extends Error {}

//the file name for a picture: qsa-W6MSH-2026-12-04-1922.png (UTC)
export function getImageFileName(call, date = new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    const day = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
    const time = `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}`;
    const name = ["qsa", call, day, time].filter(Boolean).join("-");

    //a callsign can have a /
    return `${name.replace(/[^A-Za-z0-9-]/g, "_")}.png`;
}

const toFile = (blob, fileName) =>
    new File([blob], fileName, { type: "image/png" });

//the middle of what was clicked, for the mac share sheet to point at. In CSS
//pixels from the top left of the window
export function getAnchor(event) {
    const rect = event?.currentTarget?.getBoundingClientRect?.();
    if (!rect) return undefined;

    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

//whether shareImage can open a share sheet here
export function canShareImage() {
    if (PLATFORM === Platform.DESKTOP) {
        return /Macintosh|Windows/.test(navigator.userAgent);
    }

    //some browsers can share, but not files
    try {
        const probe = toFile(new Blob([], { type: "image/png" }), "map.png");
        return !!navigator.canShare?.({ files: [probe] });
    } catch {
        return false;
    }
}

//opens the share sheet with the picture and a line of text. title heads the
//windows share window. anchor is where the share button is (see getAnchor),
//for the mac share sheet to point at. Returns false if the person closed the
//web share sheet without sharing
export async function shareImage(blob, { fileName, text, title, anchor }) {
    if (!canShareImage()) {
        throw new Error("Sharing isn't available here");
    }

    if (PLATFORM === Platform.DESKTOP) {
        //headers are ASCII, so text is encoded
        const headers = {
            "x-file-name": fileName,
            "x-share-text": encodeURIComponent(text ?? ""),
            "x-share-title": encodeURIComponent(title ?? ""),
        };
        if (anchor) {
            headers["x-share-x"] = String(anchor.x);
            headers["x-share-y"] = String(anchor.y);
        }

        await invoke("share_image", await blob.arrayBuffer(), { headers });
        return true;
    }

    try {
        await navigator.share({ files: [toFile(blob, fileName)], text });
        return true;
    } catch (e) {
        if (e.name === "AbortError") return false;
        if (e.name === "NotAllowedError") throw new ShareNeedsClickError();
        throw e;
    }
}

//puts the picture on the clipboard. picture is the PNG blob, or a promise of
//it (see the top of this file)
export async function copyImage(picture) {
    if (PLATFORM === Platform.DESKTOP) {
        const blob = await picture;
        await invoke("copy_image", await blob.arrayBuffer());
        return;
    }

    await navigator.clipboard.write([
        new ClipboardItem({ "image/png": Promise.resolve(picture) }),
    ]);
}

//saves the picture to a file: a download on the web, a save dialog on
//desktop. Returns the file's name, or null if the dialog was cancelled
export async function saveImage(blob, fileName) {
    if (PLATFORM === Platform.DESKTOP) {
        return invoke("save_image", await blob.arrayBuffer(), {
            headers: { "x-file-name": fileName },
        });
    }

    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    //let the download start before letting go of the blob
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return fileName;
}
