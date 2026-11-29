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

import Spot from "./Spot";

//a station we decoded with WSJT-X: it is the sender and we are the receiver.
//Anything we couldn't work out is undefined. receptionDate is when we got it,
//which is what says how fresh it is, and transmissionDate the time WSJT-X
//stamped on it (a recording played back has the original time).
//
//As well as what is on a Spot, it has:
//  decodeType (DecodeType), toCall, cqModifier
//  report: SNR in the message, for report messages
//  text: the message as decoded
//  lowConfidence
//  raw: the original WSJT-X event, needed to send a Reply
//  locationSource, of senderLocation: "message", "history" (decoded earlier),
//  "spot" (from PSK Reporter) or "country" (approximate)
export default class WsjtxSpot extends Spot {}
