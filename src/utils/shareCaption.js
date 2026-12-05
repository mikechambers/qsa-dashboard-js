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
//shows. It is laid out as a banner (see ShareBanner), and also given as one
//line of text, sent with a shared picture

import { SHARE_MAX_BANDS } from "@/consts/config";
import { Band } from "@/enums/Band";
import { SPOT_TYPE_INFO, SpotType } from "@/enums/SpotType";
import { TimeMode } from "@/enums/TimeMode";
import { getShortTimeZoneName } from "@/utils/date";
import {
    convertAndFormatDistance,
    formatFrequency,
    formatTime,
} from "@/utils/view";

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

//+6, -16: a report without its unit, for the banner
const formatSnr = (snr) => `${snr > 0 ? "+" : ""}${snr}`;

//one of the banner's labelled values: { label, value, unit }, with snr for a
//report (its color bar), call for a furthest spot, or band, mode and
//frequency (MHz, "" if not known)
const distanceStat = (label, km, unitType) => {
    const { d, unit } = convertAndFormatDistance(km, unitType);
    return { label, value: d, unit };
};

const reportStat = (label, report) =>
    report && {
        label,
        value: formatSnr(report.snr),
        unit: "dB",
        snr: report.snr,
    };

//the reports on a row. A QSO's are the ones exchanged. A spot's are named
//like the rest of the app: TX, they heard you, and RX, you heard them
const reportStats = (row) =>
    row.type === SpotType.QSO
        ? [
              reportStat("Sent", row.youHearThem),
              reportStat("Rcvd", row.theyHearYou),
          ]
        : [
              reportStat("TX", row.theyHearYou),
              reportStat("RX", row.youHearThem),
          ];

//how the station is related to us, under its callsign
const relation = (row, myCall) => {
    switch (row.type) {
        case SpotType.QSO:
            return `worked by ${myCall}`;
        case SpotType.TX:
            return `heard ${myCall}`;
        default:
            return `heard by ${myCall}`;
    }
};

//the date and time under it: one time, or a range
const dateTime = (from, to, timeMode) => {
    const zone = getShortTimeZoneName(timeMode);
    const fromDate = formatDate(from, timeMode);
    const toDate = formatDate(to, timeMode);
    const fromTime = formatTime(from, timeMode);
    const toTime = formatTime(to, timeMode);

    return {
        date: fromDate === toDate ? fromDate : `${fromDate} – ${toDate}`,
        time:
            fromTime === toTime && fromDate === toDate
                ? `${fromTime} ${zone}`
                : `${fromTime}–${toTime} ${zone}`,
    };
};

//the banner for one row
const rowBanner = (row, myCall, unitType, timeMode) => ({
    type: row.type,
    tag: `${SPOT_TYPE_INFO[row.type].name}${row.dx ? " DX" : ""}`,
    call: row.call,
    subtitle: [
        row.dxcc?.shortName,
        row.location?.grid,
        row.dxcc?.ituZone != null && `ITU ${row.dxcc.ituZone}`,
        row.dxcc?.cqZone != null && `CQ ${row.dxcc.cqZone}`,
        relation(row, myCall),
    ]
        .filter(Boolean)
        .join(" · "),
    stats: [
        row.distance !== undefined &&
            distanceStat("Distance", row.distance, unitType),
        (row.band || row.mode) && {
            label: "Band",
            band: row.band,
            mode: row.mode,
            frequency: formatFrequency(row.frequency),
        },
        ...reportStats(row),
    ].filter(Boolean),
    ...(row.date ? dateTime(row.date, row.date, timeMode) : {}),
});

//the banner for everything on the map
const allBanner = (rows, myCall, grid, unitType, timeMode) => {
    const ofType = (type) => rows.filter((r) => r.type === type);
    //lowest first
    const bands = [...new Set(rows.map((r) => r.band).filter(Boolean))].sort(
        (a, b) => Band.cases.indexOf(a) - Band.cases.indexOf(b),
    );

    const counts = Object.entries(COUNT_LABELS)
        .map(([type, [, many]]) => {
            const n = ofType(type).length;
            return n > 0 && { label: many, value: n.toLocaleString("en-US") };
        })
        .filter(Boolean);

    const furthestStat = (label, row) =>
        row && {
            ...distanceStat(label, row.distance, unitType),
            call: row.call,
        };

    //as in describeAll: a log's old QSOs don't stretch the time range
    const spots = rows.filter((r) => r.type !== SpotType.QSO);
    const times = (spots.length ? spots : rows).map((r) => r.date.getTime());

    return {
        call: myCall,
        subtitle: [
            grid,
            ...(bands.length <= SHARE_MAX_BANDS ? bands.map(formatBand) : []),
        ]
            .filter(Boolean)
            .join(" · "),
        stats: rows.length
            ? [
                  ...counts,
                  furthestStat("Furthest TX", furthest(ofType(SpotType.TX))),
                  furthestStat(
                      "Furthest RX",
                      furthest([
                          ...ofType(SpotType.RX),
                          ...ofType(SpotType.CQ),
                      ]),
                  ),
              ].filter(Boolean)
            : [{ label: "Spots", value: "None yet" }],
        ...(times.length
            ? dateTime(
                  new Date(Math.min(...times)),
                  new Date(Math.max(...times)),
                  timeMode,
              )
            : {}),
    };
};

//the caption for a picture of the map:
//
//  {
//      title, details: [strings], //the one line of text
//      banner: { type, tag, call, subtitle, stats, date, time }, //its layout.
//          type and tag only for a row
//  }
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
            banner: allBanner(rows, myCall, grid, unitType, timeMode),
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
        banner: rowBanner(row, myCall, unitType, timeMode),
    };
}

//the caption as one line of text, sent with a shared picture
export const getShareText = ({ title, details }) =>
    [title, ...details].join(" · ");
