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

import { describe, expect, it } from "vitest";
import Qso from "@/models/Qso";
import { Band } from "@/enums/Band";
import { Mode } from "@/enums/Mode";
import {
    getWorkedGrids,
    importAdif,
    isNewGrid,
    loadQsos,
    mergeQsos,
} from "@/utils/qsos";
import { getGridSquare } from "@/utils/radio";

const record = {
    CALL: "k1abc",
    QSO_DATE: "20261129",
    TIME_ON: "1530",
    FREQ: "14.075123",
    MODE: "FT8",
    GRIDSQUARE: "FN42ab12",
    MY_GRIDSQUARE: "CM87",
    RST_SENT: "-12",
    RST_RCVD: "+03",
    STATION_CALLSIGN: "W6MSH",
    LOTW_QSL_RCVD: "Y",
};

describe("Qso.fromAdif", () => {
    it("reads a WSJT-X record", () => {
        const qso = Qso.fromAdif(record);

        expect(qso.senderCall).toBe("K1ABC");
        expect(qso.receiverCall).toBe("W6MSH");
        expect(qso.date).toEqual(new Date(Date.UTC(2026, 10, 29, 15, 30)));
        expect(qso.frequency).toBe(14_075_123);
        expect(qso.band).toBe(Band.B20M);
        expect(qso.mode).toBe(Mode.FT8);
        expect(qso.senderLocation.grid).toBe("FN42ab");
        expect(qso.receiverLocation.grid).toBe("CM87");
        expect(qso.snr).toBe(-12);
        expect(qso.reportReceived).toBe(3);
        expect(qso.confirmed).toBe(true);
        expect(qso.id).toBe(qso.qsoId);
    });

    it("needs a callsign and date", () => {
        expect(Qso.fromAdif({ ...record, CALL: "" })).toBeUndefined();
        expect(Qso.fromAdif({ ...record, QSO_DATE: "2026" })).toBeUndefined();
    });

    it("doesn't read RST as dB in RTTY, PSK and Olivia", () => {
        for (const MODE of ["RTTY", "PSK31", "PSK63", "OLIVIA"]) {
            const qso = Qso.fromAdif({ ...record, MODE, RST_SENT: "599" });
            expect(qso.snr).toBeUndefined();
        }
    });

    it("ignores a report too big to be dB", () => {
        expect(
            Qso.fromAdif({ ...record, RST_SENT: "599" }).snr,
        ).toBeUndefined();
        expect(Qso.fromAdif({ ...record, RST_SENT: "+05" }).snr).toBe(5);
    });

    it("prefers the band field, and the submode", () => {
        const qso = Qso.fromAdif({
            ...record,
            BAND: "40M",
            MODE: "MFSK",
            SUBMODE: "FT4",
        });

        expect(qso.band).toBe(Band.B40M);
        expect(qso.mode).toBe(Mode.FT4);
    });

    it("leaves out what it can't read", () => {
        const qso = Qso.fromAdif({
            CALL: "N0X",
            QSO_DATE: "20260101",
            MODE: "SSB",
            RST_SENT: "59",
            GRIDSQUARE: "ZZ99",
        });

        expect(qso.band).toBeUndefined();
        expect(qso.frequency).toBeUndefined();
        expect(qso.snr).toBeUndefined();
        expect(qso.senderLocation).toBeUndefined();
        expect(qso.confirmed).toBe(false);
        expect(qso.cqZone).toBeUndefined();
        expect(qso.ituZone).toBeUndefined();
    });

    it("reads the CQ and ITU zones, if the log has them", () => {
        const qso = Qso.fromAdif({ ...record, CQZ: "5", ITUZ: "08" });
        expect(qso.cqZone).toBe(5);
        expect(qso.ituZone).toBe(8);
        //and keeps them, so they are there when it is loaded again
        expect(qso.adif).toMatchObject({ CQZ: "5", ITUZ: "08" });

        const bad = Qso.fromAdif({ ...record, CQZ: "41", ITUZ: "x" });
        expect(bad.cqZone).toBeUndefined();
        expect(bad.ituZone).toBeUndefined();
    });
});

describe("importing", () => {
    const text = (calls) =>
        calls
            .map(
                (c, i) =>
                    `<CALL:${c.length}>${c}<QSO_DATE:8>2026112${i}<TIME_ON:4>1200<MODE:3>FT8<EOR>`,
            )
            .join("\n");

    it("adds new QSOs, newest first", () => {
        const result = importAdif(text(["K1A", "K2B"]), []);

        expect(result.added).toBe(2);
        expect(result.duplicates).toBe(0);
        expect(result.qsos.map((q) => q.senderCall)).toEqual(["K2B", "K1A"]);
    });

    it("skips QSOs it already has", () => {
        const first = importAdif(text(["K1A"]), []);
        const second = importAdif(text(["K1A", "K2B"]), first.qsos);

        expect(second.added).toBe(1);
        expect(second.duplicates).toBe(1);
        expect(second.qsos).toHaveLength(2);
    });

    it("counts records it can't use", () => {
        const result = importAdif("<CALL:3>K1A<EOR>", []);
        expect(result.skipped).toBe(1);
        expect(result.qsos).toEqual([]);
    });

    it("matches the same contact logged with and without seconds", () => {
        const withSeconds = Qso.fromAdif({ ...record, TIME_ON: "153042" });
        const withoutSeconds = Qso.fromAdif({ ...record, TIME_ON: "1530" });

        expect(withSeconds.id).toBe(withoutSeconds.id);
        expect(mergeQsos([withSeconds], [withoutSeconds]).added).toBe(0);
    });

    it("keeps contacts a minute apart", () => {
        const a = Qso.fromAdif({ ...record, TIME_ON: "1530" });
        const b = Qso.fromAdif({ ...record, TIME_ON: "1531" });
        expect(a.id).not.toBe(b.id);
    });

    it("drops duplicates within one import", () => {
        const qso = Qso.fromAdif(record);
        expect(mergeQsos([qso, qso], []).added).toBe(1);
    });

    it("lists the QSOs it adds", () => {
        const { qsos } = importAdif(text(["K1A"]), []);
        const again = importAdif(text(["K1A", "K2B"]), qsos);

        expect(again.addedQsos.map((q) => q.senderCall)).toEqual(["K2B"]);
    });

    it("saves and loads", () => {
        const { qsos } = importAdif(text(["K1A", "K2B"]), []);
        //as saved, oldest first
        const saved = qsos.map((qso) => qso.adif).toReversed();
        const loaded = loadQsos(structuredClone(saved));

        expect(loaded.map((q) => q.id)).toEqual(qsos.map((q) => q.id));
        expect(loadQsos(undefined)).toEqual([]);
    });
});

describe("new grids", () => {
    const worked = getWorkedGrids([
        Qso.fromAdif(record),
        Qso.fromAdif({ ...record, GRIDSQUARE: "" }),
    ]);

    it("collects the 4 character squares in the log", () => {
        expect([...worked]).toEqual(["FN42"]);
    });

    it("calls a grid new when the log doesn't have it", () => {
        expect(isNewGrid("CM87", worked)).toBe(true);
        expect(isNewGrid("FN42", worked)).toBe(false);
        expect(isNewGrid("fn42xx", worked)).toBe(false);
    });

    it("calls nothing new without a grid or a log", () => {
        expect(isNewGrid(undefined, worked)).toBe(false);
        expect(isNewGrid("CM87", new Set())).toBe(false);
        expect(isNewGrid("CM87", undefined)).toBe(false);
    });
});

describe("known modes only", () => {
    const text =
        "<CALL:3>K1A<QSO_DATE:8>20261120<MODE:3>FT8<EOR>" +
        "<CALL:3>K2B<QSO_DATE:8>20261121<MODE:2>FM<EOR>";

    it("imports every mode by default", () => {
        const result = importAdif(text, []);
        expect(result.added).toBe(2);
        expect(result.otherModes).toBe(0);
    });

    it("leaves out modes the app doesn't know", () => {
        const result = importAdif(text, [], { knownModesOnly: true });
        expect(result.otherModeQsos.map((q) => q.adif.MODE)).toEqual(["FM"]);
        expect(result.qsos.map((q) => q.senderCall)).toEqual(["K1A"]);
        expect(result.otherModes).toBe(1);
        expect(result.duplicates).toBe(0);
    });
});

describe("what an import kept", () => {
    it("lists the QSOs read, added or already there", () => {
        const text = "<CALL:3>K1A<QSO_DATE:8>20261120<MODE:3>FT8<EOR>";
        const first = importAdif(text, []);
        const again = importAdif(text, first.qsos);

        expect(first.kept.map((q) => q.senderCall)).toEqual(["K1A"]);
        expect(again.kept.map((q) => q.senderCall)).toEqual(["K1A"]);
        expect(again.added).toBe(0);
    });
});

describe("getGridSquare", () => {
    it("is the 4 character square, upper case", () => {
        expect(getGridSquare("fn42ab")).toBe("FN42");
        expect(getGridSquare("CM87")).toBe("CM87");
    });

    it("is undefined for anything shorter", () => {
        expect(getGridSquare("FN")).toBeUndefined();
        expect(getGridSquare(undefined)).toBeUndefined();
    });
});
