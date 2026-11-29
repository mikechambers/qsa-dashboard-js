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

//works out the status of each RX spot: whether its station is calling CQ,
//calling us or being worked right now

import { CQ_EXPIRY_MS } from "@/consts/config";
import { DecodeType } from "@/enums/DecodeType";
import { LocationSource } from "@/enums/LocationSource";
import { SpotType } from "@/enums/SpotType";

//messages that end a contact, so aren't calling us
const SIGN_OFFS = [DecodeType.RR73, DecodeType.SEVENTY_THREE];

//whether the next thing WSJT-X will send is a CQ
export const isCallingCq = (status) => /^CQ\b/.test(status.txMessage ?? "");

//the station WSJT-X is working, from its status
export function getWorkingCall(status) {
    if (!status || !(status.txEnabled || status.transmitting)) return;

    //while calling CQ, the DX call can be left over from the last contact
    if (isCallingCq(status)) return;

    return status.dxCall || undefined;
}

//a station is kept once for each band it was heard on
const rxSpotId = ({ senderCall, band }) => `${senderCall}|${band ?? ""}`;

//the latest spot of each station on each band, newest first, from the RX
//spots. newer and older must be newest first, and everything in newer more
//recent than older
export function mergeRx(newer, older, limit) {
    const latest = new Map();

    for (const spot of [...newer, ...older]) {
        if (!spot.senderCall) continue;

        const id = rxSpotId(spot);
        if (!latest.has(id)) latest.set(id, spot);
        if (latest.size >= limit) break;
    }

    return [...latest.values()];
}

//the same for reports that don't arrive in order, as from PSK Reporter
export const mergeLateRx = (batch, prev, limit) =>
    mergeRx(
        [...batch, ...prev].sort((a, b) => b.date - a.date),
        [],
        limit,
    );

//spots are RX spots, newest first. Returns { type, spot, callingYou,
//working } for each station heard on each band. band is the one WSJT-X is on:
//only a station on it can be calling CQ, calling us or being worked. live is
//false once WSJT-X has gone, when none of them can be. Only a WsjtxSpot has a
//message, so others are never any of those
export function getRxSpotStatuses(
    spots,
    { now = Date.now(), band, myCall, workingCall, live = true } = {},
) {
    const seen = new Set();
    const rxSpotStatuses = [];

    for (const spot of spots) {
        const call = spot.senderCall;

        if (!call || call === myCall) continue;

        //only the latest thing a station said counts
        const id = rxSpotId(spot);
        if (seen.has(id)) continue;
        seen.add(id);

        const onBand = live && (!band || spot.band === band);
        const recent = onBand && now - spot.date.getTime() <= CQ_EXPIRY_MS;
        const working = onBand && call === workingCall;

        rxSpotStatuses.push({
            type:
                recent && spot.decodeType === DecodeType.CQ
                    ? SpotType.CQ
                    : SpotType.RX,
            spot,
            callingYou:
                recent &&
                !working &&
                Boolean(myCall) &&
                spot.toCall === myCall &&
                !SIGN_OFFS.includes(spot.decodeType),
            working,
        });
    }

    return rxSpotStatuses;
}

//whether we know where an RX spot's station is. The middle of its country isn't
//good enough to put it on the map
export const isMappable = (spot) =>
    Boolean(spot.senderLocation) &&
    spot.locationSource !== LocationSource.COUNTRY;

//the RX spot statuses to show, given the type filter ({ [SpotType]: boolean })
export const getShownRxSpotStatuses = (rxSpotStatuses, show) =>
    rxSpotStatuses.filter((s) => show[s.type]);
