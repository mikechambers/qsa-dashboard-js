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

//the text along the bottom of a shared map picture: what the picture shows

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

//who heard who, for a row (see tableRows)
const describeRow = (row, myCall) => {
    switch (row.type) {
        case SpotType.QSO:
            return `${myCall} worked ${row.call}`;
        case SpotType.TX:
            return `${row.call} heard ${myCall}`;
        case SpotType.CQ:
            return `${myCall} heard ${row.call} calling CQ${row.dx ? " DX" : ""}`;
        default:
            return `${myCall} heard ${row.call}`;
    }
};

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

//the caption for a picture of the map: { title, details: [strings] }.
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
        return {
            title: [myCall, grid].filter(Boolean).join(" · "),
            details: describeAll(rows, unitType, timeMode),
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
    };
}

//the caption as one line of text, sent with a shared picture
export const getShareText = ({ title, details }) =>
    [title, ...details].join(" · ");
