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
import {
    NO_SELECTION,
    getTxSpotCall,
    getRxSpotCall,
    hoverSelection,
    pinSelection,
    txSpotKey,
    rxSpotKey,
    unpinSelection,
} from "@/utils/selection";

describe("selection keys", () => {
    it("tells TX and RX spots apart", () => {
        expect(getTxSpotCall(txSpotKey("N2DEF", "20M"))).toBe("N2DEF");
        expect(getRxSpotCall(txSpotKey("N2DEF", "20M"))).toBeUndefined();
        expect(getRxSpotCall(rxSpotKey("VE3ABC/P"))).toBe("VE3ABC/P");
        expect(getTxSpotCall(rxSpotKey("K1ABC"))).toBeUndefined();
    });

    it("handles nothing selected", () => {
        expect(getTxSpotCall(undefined)).toBeUndefined();
        expect(getRxSpotCall(undefined)).toBeUndefined();
    });
});

describe("selection", () => {
    it("previews what is hovered", () => {
        const first = hoverSelection(NO_SELECTION, txSpotKey("N2DEF"));
        expect(first).toEqual({ key: "tx-N2DEF", pinned: false });
        expect(hoverSelection(first, rxSpotKey("K1ABC"))).toEqual({
            key: "rx-K1ABC",
            pinned: false,
        });
    });

    it("doesn't change when there is nothing new to preview", () => {
        const selection = hoverSelection(NO_SELECTION, txSpotKey("N2DEF"));
        expect(hoverSelection(selection, txSpotKey("N2DEF"))).toBe(selection);
        expect(hoverSelection(selection, undefined)).toBe(selection);
    });

    it("keeps what is pinned when something else is hovered", () => {
        const pinned = pinSelection(rxSpotKey("K1ABC"));
        expect(hoverSelection(pinned, txSpotKey("N2DEF"))).toBe(pinned);
    });

    it("replaces what is pinned when something else is clicked", () => {
        expect(pinSelection(txSpotKey("W3GHI"))).toEqual({
            key: "tx-W3GHI",
            pinned: true,
        });
    });

    it("clears when nothing is clicked", () => {
        expect(pinSelection(undefined)).toBe(NO_SELECTION);
    });

    it("stays selected when unpinned, until something else is hovered", () => {
        const unpinned = unpinSelection(pinSelection(txSpotKey("N2DEF")));
        expect(unpinned).toEqual({ key: "tx-N2DEF", pinned: false });
        expect(hoverSelection(unpinned, txSpotKey("W3GHI")).key).toBe(
            "tx-W3GHI",
        );
    });
});
