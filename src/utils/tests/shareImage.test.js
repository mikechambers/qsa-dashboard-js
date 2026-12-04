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

import { describe, expect, it } from "vitest";
import { getAnchor, getImageFileName } from "@/utils/shareImage";

describe("getImageFileName", () => {
    const date = new Date("2026-12-04T19:22:41Z");

    it("names the picture by callsign and UTC time", () => {
        expect(getImageFileName("W6MSH", date)).toBe(
            "qsa-W6MSH-2026-12-04-1922.png",
        );
    });

    it("keeps a callsign's / out of the name", () => {
        expect(getImageFileName("W6MSH/P", date)).toBe(
            "qsa-W6MSH_P-2026-12-04-1922.png",
        );
    });

    it("works without a callsign", () => {
        expect(getImageFileName(undefined, date)).toBe(
            "qsa-2026-12-04-1922.png",
        );
    });
});

describe("getAnchor", () => {
    it("is the middle of what was clicked", () => {
        const event = {
            currentTarget: {
                getBoundingClientRect: () => ({
                    left: 100,
                    top: 600,
                    width: 80,
                    height: 30,
                }),
            },
        };

        expect(getAnchor(event)).toEqual({ x: 140, y: 615 });
    });

    it("is undefined without a click", () => {
        expect(getAnchor(undefined)).toBeUndefined();
    });
});
