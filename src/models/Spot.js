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
import { epochToDate } from "@/utils/date";

//one reception report: sender was heard by receiver. Ours are in two lists,
//seen spots (we are the sender) and heard spots (we are the receiver)
export default class Spot {
    sequence;
    frequency; //Hz
    mode;
    snr; //how well the receiver hears the sender
    receptionDate; //when it was heard
    transmissionDate;
    senderCall;
    senderLocation;
    receiverCall;
    receiverLocation;
    senderDXCC;
    receiverDXCC;
    band;
    //km between us and the other station. Added later (see utils/spots), as
    //it depends on where we are now
    distance;

    //subclasses must not declare class fields, as they would be set after
    //this, wiping what it assigned
    constructor(values = {}) {
        Object.assign(this, values);
    }

    //a changed copy, of the same class
    with(changes) {
        return new this.constructor({ ...this, ...changes });
    }

    get date() {
        return this.receptionDate ?? this.transmissionDate;
    }

    get id() {
        return this.sequence;
    }

    static fromData(data) {
        const receptionDate = epochToDate(data.t);
        const transmissionDate = epochToDate(data.t_tx);

        const senderLocation = gridToLocation(data.sl);

        const receiverLocation = gridToLocation(data.rl);

        const senderDXCC = getDXCCEntity(data.sa);
        const receiverDXCC = getDXCCEntity(data.ra);

        const band = Band.fromData(data.b);
        const mode = Mode.fromData(data.md);

        return new Spot({
            sequence: data.sq,
            frequency: data.f,
            mode: mode,
            snr: data.rp,
            receptionDate: receptionDate,
            transmissionDate: transmissionDate,
            senderCall: data.sc,
            senderLocation: senderLocation,
            receiverCall: data.rc,
            receiverLocation: receiverLocation,
            senderDXCC: senderDXCC,
            receiverDXCC: receiverDXCC,
            band: band,
        });
    }
}
