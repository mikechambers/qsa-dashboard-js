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

//helpers for the QSOs imported from a log

import Qso from "@/models/Qso";
import { Mode } from "@/enums/Mode";
import { parseAdif } from "@/utils/adif";
import { getGridSquare } from "@/utils/radio";

//adds QSOs to the ones we have, newest first. One we already have (the same
//call, band, mode and time) is skipped, so importing a log again only adds
//what is new. Returns { qsos, added, addedQsos }
export function mergeQsos(incoming, prev) {
    const known = new Set(prev.map((qso) => qso.id));
    const added = incoming.filter((qso) => {
        if (known.has(qso.id)) return false;
        known.add(qso.id);
        return true;
    });

    return {
        qsos: [...added, ...prev].sort((a, b) => b.date - a.date),
        added: added.length,
        addedQsos: added,
    };
}

//reads an ADIF file into the QSOs we have. With knownModesOnly, QSOs in
//modes the app doesn't know are left out. Returns { qsos, added, addedQsos,
//duplicates, skipped, otherModes, kept, otherModeQsos }, where skipped is
//records with no callsign or date, otherModes is how many QSOs were left out
//for their mode (otherModeQsos, those QSOs), and kept is the QSOs read that
//weren't (added or already there)
export function importAdif(text, prev, { knownModesOnly = false } = {}) {
    const records = parseAdif(text);
    const read = records.map(Qso.fromAdif).filter(Boolean);
    const kept = knownModesOnly
        ? read.filter((qso) => qso.mode !== Mode.UNKNOWN)
        : read;
    const { qsos, added, addedQsos } = mergeQsos(kept, prev);

    return {
        qsos,
        added,
        addedQsos,
        duplicates: kept.length - added,
        skipped: records.length - read.length,
        otherModes: read.length - kept.length,
        kept,
        otherModeQsos: knownModesOnly
            ? read.filter((qso) => qso.mode === Mode.UNKNOWN)
            : [],
    };
}

//the QSOs from what was saved: the ADIF fields of each (see qsoStore), in
//any order. Newest first, without duplicates
export const loadQsos = (saved) =>
    Array.isArray(saved)
        ? mergeQsos(saved.map(Qso.fromAdif).filter(Boolean), []).qsos
        : [];

//the 4 character grid squares with a QSO, upper case
export const getWorkedGrids = (qsos) =>
    new Set(
        qsos
            .map((qso) => getGridSquare(qso.senderLocation?.grid))
            .filter(Boolean),
    );

//whether grid isn't in workedGrids (from getWorkedGrids), on any band. False
//without a grid or without a log, as then nothing can be called new
export const isNewGrid = (grid, workedGrids) => {
    const square = getGridSquare(grid);
    return Boolean(square && workedGrids?.size && !workedGrids.has(square));
};
