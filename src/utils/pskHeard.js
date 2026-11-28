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

//stations we have heard according to PSK Reporter, for when WSJT-X isn't the
//source. They are made into Decodes, so the rest of the app shows them the same
//way

import { mergeHeard } from "@/utils/activeStations";
import Decode from "@/models/Decode";

//spot is a report we sent, so the station heard is its sender. There is no
//message text, so they are never calling CQ, calling us or being worked
export const decodeFromSpot = (spot) =>
    new Decode({
        id: spot.id,
        date: spot.date,
        //reports arrive late, so ages are from when we heard them
        receivedAt: spot.date,
        call: spot.senderCall,
        snr: spot.snr,
        frequency: spot.frequency,
        band: spot.band,
        mode: spot.mode,
        location: spot.senderLocation,
        locationSource: "spot",
        dxcc: spot.senderDXCC,
    });

//the latest report of each station on each band, newest first. Reports don't
//arrive in order, so they are sorted first
export const mergePskHeard = (batch, prev, limit) =>
    mergeHeard(
        [...batch, ...prev].sort((a, b) => b.receivedAt - a.receivedAt),
        [],
        limit,
    );
