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
//A file is an optional header, ended by <EOH>, then records, each ended by
//<EOR>. A field is <NAME:LENGTH>VALUE or <NAME:LENGTH:TYPE>VALUE, and
//anything between fields is ignored

//the records in text, as objects of field name (upper case) to value. A
//record with no fields is left out
export function parseAdif(text) {
    const records = [];
    if (typeof text !== "string") return records;

    //the header can have fields of its own, so skip past it
    const headerEnd = text.search(/<eoh>/i);
    let pos = headerEnd === -1 ? 0 : headerEnd + "<eoh>".length;

    let record = {};

    while (pos < text.length) {
        const start = text.indexOf("<", pos);
        if (start === -1) break;

        const end = text.indexOf(">", start);
        if (end === -1) break;

        const [name, length] = text.slice(start + 1, end).split(":");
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

        record[field] = text.slice(pos, pos + count);
        pos += count;
    }

    return records;
}
