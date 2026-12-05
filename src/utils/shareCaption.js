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

//the caption along the bottom of a shared map picture: what the picture
//shows, beside the detail card. It is shown as a slim banner (see
//ShareBanner), and also given as one line of text, sent with a shared picture

import { SpotType } from "@/enums/SpotType";
import { TimeMode } from "@/enums/TimeMode";
import { getShortTimeZoneName } from "@/utils/date";
import { convertAndFormatDistance, formatTime } from "@/utils/view";

//+6 dB, -16 dB
export const formatReport = (snr) => `${snr > 0 ? "+" : ""}${snr} dB`;

const formatDistance = (km, unitType) => {
    const { d, unit } = convertAndFormatDistance(km, unitType);
    return `${d} ${unit}`;
};

//Dec 4, 2026, in the time mode being shown
const formatDate = (date, timeMode) =>
    new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: timeMode === TimeMode.UTC ? "UTC" : undefined,
    }).format(date);

//Dec 4, 2026 18:22 UTC
export const formatWhen = (date, timeMode) =>
    `${formatDate(date, timeMode)} ${formatTime(date, timeMode)} ${getShortTimeZoneName(timeMode)}`;

//Dec 4, 2026 18:00–18:44 UTC, or with both dates if they differ
export const formatRange = (from, to, timeMode) => {
    const zone = getShortTimeZoneName(timeMode);
    const fromDate = formatDate(from, timeMode);
    const toDate = formatDate(to, timeMode);

    if (fromDate === toDate) {
        return `${fromDate} ${formatTime(from, timeMode)}–${formatTime(to, timeMode)} ${zone}`;
    }
    return `${fromDate} ${formatTime(from, timeMode)} – ${toDate} ${formatTime(to, timeMode)} ${zone}`;
};

//20M is shown as 20m
const formatBand = (band) => band?.toLowerCase();

//who heard who, for a row (see tableRows), in parts, so the banner can show
//the other station's callsign in its own color: [{ text, call }]
const describeRowParts = (row, myCall) => {
    const call = { text: row.call, call: true };
    switch (row.type) {
        case SpotType.QSO:
            return [{ text: `${myCall} worked ` }, call];
        case SpotType.TX:
            return [call, { text: ` heard ${myCall}` }];
        case SpotType.CQ:
            return [
                { text: `${myCall} heard ` },
                call,
                { text: ` calling CQ${row.dx ? " DX" : ""}` },
            ];
        default:
            return [{ text: `${myCall} heard ` }, call];
    }
};

const describeRow = (row, myCall) =>
    describeRowParts(row, myCall)
        .map((part) => part.text)
        .join("");

//the signal reports a row has. A QSO has both
const describeReports = (row) => {
    if (row.type === SpotType.QSO) {
        return [
            row.youHearThem && `sent ${formatReport(row.youHearThem.snr)}`,
            row.theyHearYou && `rcvd ${formatReport(row.theyHearYou.snr)}`,
        ];
    }

    const report = row.type === SpotType.TX ? row.theyHearYou : row.youHearThem;
    return [report && formatReport(report.snr)];
};

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const COUNT_LABELS = {
    [SpotType.TX]: ["TX spot", "TX spots"],
    [SpotType.RX]: ["RX spot", "RX spots"],
    [SpotType.CQ]: ["CQ", "CQs"],
    [SpotType.QSO]: ["QSO", "QSOs"],
};

const furthest = (rows) =>
    rows.reduce(
        (best, row) =>
            row.distance !== undefined &&
            (!best || row.distance > best.distance)
                ? row
                : best,
        undefined,
    );

//what is on the map, when nothing is selected
const describeAll = (rows, unitType, timeMode) => {
    if (!rows.length) return ["No spots yet"];

    const ofType = (type) => rows.filter((r) => r.type === type);

    const counts = Object.entries(COUNT_LABELS)
        .map(([type, [one, many]]) => {
            const n = ofType(type).length;
            return n > 0 && plural(n, one, many);
        })
        .filter(Boolean);

    //the furthest each way, like the summary pods
    const furthestTx = furthest(ofType(SpotType.TX));
    const furthestRx = furthest([
        ...ofType(SpotType.RX),
        ...ofType(SpotType.CQ),
    ]);

    //the spots' times. A log can go back years, so its QSOs only count
    //when there is nothing else
    const spots = rows.filter((r) => r.type !== SpotType.QSO);
    const times = (spots.length ? spots : rows).map((r) => r.date.getTime());

    return [
        ...counts,
        furthestTx &&
            `furthest TX ${formatDistance(furthestTx.distance, unitType)} ${furthestTx.call}`,
        furthestRx &&
            `furthest RX ${formatDistance(furthestRx.distance, unitType)} ${furthestRx.call}`,
        formatRange(
            new Date(Math.min(...times)),
            new Date(Math.max(...times)),
            timeMode,
        ),
    ].filter(Boolean);
};

//the caption for a picture of the map:
//
//  {
//      title, details: [strings], //the one line of text
//      banner: { title: [{ text, call }], text }, //the slim banner: a title,
//          with the other station's callsign marked, and a line after it
//  }
//
//For a row, the banner adds only what the detail card doesn't show: who
//worked or heard who, and the date. For the whole map, it sums it up.
//
//row: the selected row (see tableRows), or undefined for the whole map.
//rows: everything shown on the map, used when nothing is selected.
//myCall, grid: the station the dashboard is for
export function getShareCaption({
    row,
    rows = [],
    myCall,
    grid,
    unitType,
    timeMode,
}) {
    if (!row) {
        const title = [myCall, grid].filter(Boolean).join(" · ");
        const details = describeAll(rows, unitType, timeMode);

        return {
            title,
            details,
            banner: { title: [{ text: title }], text: details.join(" · ") },
        };
    }

    const bandMode = [formatBand(row.band), row.mode].filter(Boolean).join(" ");

    return {
        title: describeRow(row, myCall),
        details: [
            row.dxcc?.shortName,
            row.location?.grid,
            row.distance !== undefined &&
                formatDistance(row.distance, unitType),
            bandMode,
            ...describeReports(row),
            row.date && formatWhen(row.date, timeMode),
        ].filter(Boolean),
        banner: {
            title: describeRowParts(row, myCall),
            //Dec 5, 2026 · 02:37 UTC
            text:
                row.date &&
                `${formatDate(row.date, timeMode)} · ${formatTime(row.date, timeMode)} ${getShortTimeZoneName(timeMode)}`,
        },
    };
}

//the caption as one line of text, sent with a shared picture
export const getShareText = ({ title, details }) =>
    [title, ...details].join(" · ");
