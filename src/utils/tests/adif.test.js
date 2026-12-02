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
import { latin1ToBytes, parseAdif } from "@/utils/adif";

describe("parseAdif", () => {
    it("reads records after the header", () => {
        const text = `WSJT-X ADIF Export<eoh>
<call:5>K1ABC <gridsquare:4>FN42 <mode:3>FT8 <qso_date:8>20261129 <time_on:6>153000 <eor>
<call:4>W5QR<band:3>20m<eor>`;

        expect(parseAdif(text)).toEqual([
            {
                CALL: "K1ABC",
                GRIDSQUARE: "FN42",
                MODE: "FT8",
                QSO_DATE: "20261129",
                TIME_ON: "153000",
            },
            { CALL: "W5QR", BAND: "20m" },
        ]);
    });

    it("ignores fields in the header", () => {
        const text =
            "<adif_ver:5>3.1.0 <programid:6>WSJT-X <EOH><CALL:3>N0X<EOR>";
        expect(parseAdif(text)).toEqual([{ CALL: "N0X" }]);
    });

    it("works without a header", () => {
        expect(parseAdif("<CALL:3>N0X<EOR>")).toEqual([{ CALL: "N0X" }]);
    });

    it("uses the length, not the next tag, to end a value", () => {
        expect(parseAdif("<COMMENT:7>a <b> c<EOR>")).toEqual([
            { COMMENT: "a <b> c" },
        ]);
    });

    it("allows a data type in the tag", () => {
        expect(parseAdif("<FREQ:6:N>14.074<EOR>")).toEqual([
            { FREQ: "14.074" },
        ]);
    });

    it("skips empty records and a record with no end", () => {
        expect(parseAdif("<EOR><CALL:3>N0X<EOR><CALL:3>N1X")).toEqual([
            { CALL: "N0X" },
        ]);
    });

    it("returns nothing for anything that isn't text", () => {
        expect(parseAdif(undefined)).toEqual([]);
        expect(parseAdif("")).toEqual([]);
    });
});

describe("lengths in bytes", () => {
    it("reads a value with an accented letter without running on", () => {
        const text = "<call:4>W1AW<name:5>José<eor><call:4>K1AB<eor>";

        expect(parseAdif(text)).toEqual([
            { CALL: "W1AW", NAME: "José" },
            { CALL: "K1AB" },
        ]);
    });

    it("reads a file given as bytes", () => {
        const bytes = new TextEncoder().encode("<NAME:5>José<EOR>");
        expect(parseAdif(bytes)).toEqual([{ NAME: "José" }]);
    });

    it("reads a Windows code page file sent one character per byte", () => {
        //"José" in Windows-1252 is 4 bytes, the é being 0xE9
        const text = "<NAME:4>José<CALL:3>K1A<EOR>";
        expect(parseAdif(latin1ToBytes(text))).toEqual([
            { NAME: "José", CALL: "K1A" },
        ]);
    });
});

describe("the header", () => {
    it("isn't one when it comes after a record", () => {
        const text = "<CALL:3>K1A<EOR><EOH><CALL:3>K2B<EOR>";
        expect(parseAdif(text)).toEqual([{ CALL: "K1A" }, { CALL: "K2B" }]);
    });
});
