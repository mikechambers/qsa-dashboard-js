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

import { Band } from "@/enums/Band";
import { Mode } from "@/enums/Mode";
import { getDXCCEntity, gridToLocation } from "@/utils/geo";
import { isValidMaidenheadGrid, normalizeCallsign } from "@/utils/radio";
import Spot from "./Spot";
import { MAX_REPORT_DB } from "@/consts/config";

//modes where the report is RST (like 59 or 599) rather than dB, so it isn't
//read. Anything not known is treated as RST too
const RST_MODES = [
    Mode.SSB,
    Mode.CW,
    Mode.RTTY,
    Mode.PSK31,
    Mode.PSK63,
    Mode.OLIVIA,
    Mode.UNKNOWN,
];

//a 4 or 6 character grid. 8 characters are cut to 6, the most we use
const toGrid = (value) => {
    const grid = value?.trim().slice(0, 6);
    return isValidMaidenheadGrid(grid) ? grid : undefined;
};

//QSO_DATE (YYYYMMDD) and TIME_ON (HHMM or HHMMSS), in UTC
const toDate = (day, time = "0000") => {
    if (!/^\d{8}$/.test(day ?? "")) return;
    const t = time.padEnd(6, "0");

    const date = new Date(
        Date.UTC(
            Number(day.slice(0, 4)),
            Number(day.slice(4, 6)) - 1,
            Number(day.slice(6, 8)),
            Number(t.slice(0, 2)),
            Number(t.slice(2, 4)),
            Number(t.slice(4, 6)),
        ),
    );

    return Number.isNaN(date.getTime()) ? undefined : date;
};

//a report in dB, for modes that use them. undefined for RST, or anything
//too far out to be dB (such as an RST in a mode we thought was dB)
const toSNR = (value, mode) => {
    if (RST_MODES.includes(mode)) return;
    const snr = parseInt(value, 10);
    return Number.isInteger(snr) && Math.abs(snr) <= MAX_REPORT_DB
        ? snr
        : undefined;
};

//a CQ (1 to 40) or ITU (1 to 90) zone from the log, if it has one
const toZone = (value, max) => {
    const zone = parseInt(value, 10);
    return Number.isInteger(zone) && zone >= 1 && zone <= max
        ? zone
        : undefined;
};

//WSJT-X logs FT4 as MFSK with a SUBMODE of FT4, so the submode wins when it
//is one we know
const toMode = (mode, submode) => {
    const sub = Mode.fromData(submode);
    return sub !== Mode.UNKNOWN ? sub : Mode.fromData(mode);
};

//the fields read from a record. Only these are kept
const ADIF_FIELDS = [
    "CALL",
    "QSO_DATE",
    "TIME_ON",
    "FREQ",
    "BAND",
    "MODE",
    "SUBMODE",
    "GRIDSQUARE",
    "MY_GRIDSQUARE",
    "DXCC",
    "CQZ",
    "ITUZ",
    "RST_SENT",
    "RST_RCVD",
    "STATION_CALLSIGN",
    "OPERATOR",
    "QSL_RCVD",
    "LOTW_QSL_RCVD",
];

const pickAdifFields = (record) =>
    Object.fromEntries(
        ADIF_FIELDS.filter((f) => record[f] !== undefined).map((f) => [
            f,
            record[f],
        ]),
    );

//one contact from the log. Like an RX spot, the other station is the sender
//and we are the receiver, so it can be filtered and shown the same way. snr
//is the report we sent (how we heard them).
//
//As well as what is on a Spot, it has:
//  qsoId: the same for the same contact, from any import. The time is to the
//  minute, as WSJT-X logs seconds but many loggers (and LoTW) don't
//  reportReceived: the report they sent us (how they heard us), in dB
//  confirmed: by QSL card or LoTW
//  cqZone, ituZone: the zones the log gives, if any (CQZ / ITUZ)
//  adif: the fields it was made from, to save and rebuild it (see ADIF_FIELDS)
export default class Qso extends Spot {
    get id() {
        return this.qsoId;
    }

    //undefined for a record without a callsign or date
    static fromAdif(record) {
        const call = normalizeCallsign(record.CALL);
        const date = toDate(record.QSO_DATE, record.TIME_ON);
        if (!call || !date) return;

        const mhz = parseFloat(record.FREQ);
        const frequency = Number.isFinite(mhz)
            ? Math.round(mhz * 1_000_000)
            : undefined;
        const band =
            Band.fromData(record.BAND?.trim()) ??
            (frequency ? Band.fromFrequency(frequency) : undefined);
        const mode = toMode(record.MODE, record.SUBMODE);

        const grid = toGrid(record.GRIDSQUARE);
        const myGrid = toGrid(record.MY_GRIDSQUARE);
        const dxcc = parseInt(record.DXCC, 10);

        return new Qso({
            adif: pickAdifFields(record),
            qsoId: `${call}|${band ?? ""}|${mode}|${Math.floor(date.getTime() / 60_000)}`,
            frequency,
            mode,
            band,
            snr: toSNR(record.RST_SENT, mode),
            reportReceived: toSNR(record.RST_RCVD, mode),
            receptionDate: date,
            senderCall: call,
            senderLocation: grid ? gridToLocation(grid) : undefined,
            senderDXCC: Number.isInteger(dxcc)
                ? getDXCCEntity(dxcc)
                : undefined,
            receiverCall:
                normalizeCallsign(record.STATION_CALLSIGN ?? record.OPERATOR) ||
                undefined,
            receiverLocation: myGrid ? gridToLocation(myGrid) : undefined,
            confirmed:
                record.QSL_RCVD?.toUpperCase() === "Y" ||
                record.LOTW_QSL_RCVD?.toUpperCase() === "Y",
            cqZone: toZone(record.CQZ, 40),
            ituZone: toZone(record.ITUZ, 90),
        });
    }
}
