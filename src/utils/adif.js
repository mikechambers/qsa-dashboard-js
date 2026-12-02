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

//reads ADIF (.adi) files, the log format WSJT-X and most logging programs
//write. https://adif.org/316/ADIF_316.htm#ADI_File_Format
//
//a file is an optional header, ended by <EOH>, then records, each ended by
//<EOR>. A field is <NAME:LENGTH>VALUE or <NAME:LENGTH:TYPE>VALUE, and
//anything between fields is ignored.
//
//LENGTH counts bytes, not characters, so the file is read as bytes. Otherwise
//one accented letter in a name reads past the end of its value and can eat
//the next tag

const LT = "<".charCodeAt(0);
const GT = ">".charCodeAt(0);

const utf8 = new TextDecoder("utf-8", { fatal: true });
//older loggers write Windows code pages rather than UTF-8
const windows1252 = new TextDecoder("windows-1252");
const ascii = new TextDecoder("ascii");

const decode = (bytes) => {
    try {
        return utf8.decode(bytes);
    } catch {
        return windows1252.decode(bytes);
    }
};

//a file read as Latin-1 (one character per byte) back to its bytes. The
//desktop app sends files that aren't UTF-8 this way (see menu.rs)
export const latin1ToBytes = (text) =>
    Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);

//the header ends at the first <EOH>, if that comes before the first <EOR>.
//The spec says a file starting with < has no header, but real files do start
//with <ADIF_VER...>, so instead an <EOH> after a record (as when two exports
//are joined) isn't taken as a header, and the records before it are kept
const findHeaderEnd = (bytes) => {
    const text = ascii.decode(bytes).toUpperCase();
    const eoh = text.indexOf("<EOH>");
    const eor = text.indexOf("<EOR>");

    if (eoh === -1 || (eor !== -1 && eor < eoh)) return 0;
    return eoh + "<EOH>".length;
};

//the records in an ADIF file, given as text or bytes (a Uint8Array), as
//objects of field name (upper case) to value. A record with no fields is
//left out
export function parseAdif(input) {
    const records = [];

    let bytes;
    if (typeof input === "string") bytes = new TextEncoder().encode(input);
    else if (input instanceof Uint8Array) bytes = input;
    else return records;

    let pos = findHeaderEnd(bytes);
    let record = {};

    while (pos < bytes.length) {
        const start = bytes.indexOf(LT, pos);
        if (start === -1) break;

        const end = bytes.indexOf(GT, start);
        if (end === -1) break;

        const [name, length] = ascii
            .decode(bytes.subarray(start + 1, end))
            .split(":");
        const field = name.trim().toUpperCase();
        pos = end + 1;

        if (field === "EOR") {
            if (Object.keys(record).length) records.push(record);
            record = {};
            continue;
        }

        //a tag with no length, like <EOH>, has no value
        const count = parseInt(length, 10);
        if (!Number.isInteger(count) || count < 0) continue;

        record[field] = decode(bytes.subarray(pos, pos + count));
        pos += count;
    }

    return records;
}
