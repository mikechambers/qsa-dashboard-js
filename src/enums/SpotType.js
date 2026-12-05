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

//what kind of spot a table row, map pin or detail card is
const SpotTypes = {
    CQ: "CQ", //calling anyone (WSJT-X)
    RX: "RX", //any other station we hear (WSJT-X or PSK Reporter)
    TX: "TX", //heard our signal (PSK Reporter)
    QSO: "QSO", //a contact in our log (imported from ADIF)
};

export const SpotType = Object.freeze({
    ...SpotTypes,
});

//what the UI calls each type, in the order they are listed. name is the short
//form, for tags and tight spaces
export const SPOT_TYPE_INFO = Object.freeze({
    [SpotType.TX]: {
        name: "TX",
        plural: "Spots (TX)",
        description: "Spots (TX): they heard you",
        phrase: "Heard your signal",
    },
    [SpotType.RX]: {
        name: "RX",
        plural: "Spots (RX)",
        description: "Spots (RX): you heard them",
    },
    [SpotType.CQ]: {
        name: "CQ",
        plural: "CQ",
        description: "Calling CQ",
        phrase: "Calling anyone",
        //used when there is a tag such as POTA, to leave room for it
        taggedPhrase: "Calling",
    },
    [SpotType.QSO]: {
        name: "QSO",
        plural: "QSOs",
        description: "QSOs: contacts in your log",
        // phrase: "In your log",
    },
});

//a CQ asking for distant stations. Still a CQ, but marked differently
export const isCqDx = (type, spot) =>
    type === SpotType.CQ && spot.cqModifier === "DX";

export const SPOT_TYPE_LIST = Object.freeze(Object.keys(SPOT_TYPE_INFO));
