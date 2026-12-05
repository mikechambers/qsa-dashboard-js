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

import Spot from "@/models/Spot";
import { ADD_SPOT_JITTER, MIN_SNR, TX_LIMIT } from "@/consts/config";
import { addTxSpots } from "@/utils/spots";

// Mock spots for the dashboard.
//
// Every spot is first written as a raw message in the same shape PSK Reporter
// sends (sq, t, f, rp, sc, rc, sl, rl, sa, ra, b, md), then run through
// Spot.fromData, so mock spots take the same path as live ones (grids turn
// into locations, DXCC lookups, distance).
//
// All dates are relative to when this module loads, so the data always looks
// "live": your 15 hand-written spots are the newest ones (the last is 20 s old),
// and OLDER fills the rest of the last 30 minutes with a band that is opening up
// (more spots, and further away, as time gets closer to now).
//
// The random numbers are seeded, so the shape of the data is the same on every
// reload. Only the clock changes.

const SECOND = 1000;
const NOW = Date.now();

// ---- your hand-written spots: same spacing, anchored to now -----------------

const REF_LAST = Date.parse("2026-11-12T18:49:07Z"); // newest original timestamp
const at = (iso) => new Date(NOW - 20 * SECOND - (REF_LAST - Date.parse(iso)));

// ---- generated older spots --------------------------------------------------

const SENDER_CALL = "N0CALL";
const SENDER_GRID = "CM87TN";

// DXCC entity numbers, which is what PSK Reporter sends for sa / ra
const DXCC = {
    US: 291,
    CA: 1,
    MX: 50,
    JP: 339,
    KR: 137,
    AU: 150,
    NZ: 170,
    BR: 108,
    DE: 230,
    GB: 223,
    IT: 248,
};
const SENDER_DXCC = DXCC.US;

// a raw PSK Reporter style message, ready for Spot.fromData
const toData = ({
    sequence,
    date,
    mode,
    band,
    frequency,
    snr,
    call,
    grid,
    dxcc,
}) => {
    const epoch = Math.floor(date.getTime() / 1000);
    return {
        sq: sequence,
        t: epoch,
        t_tx: epoch,
        f: frequency,
        rp: snr,
        md: mode,
        b: band,
        sc: SENDER_CALL,
        rc: call,
        sl: SENDER_GRID,
        rl: grid,
        sa: SENDER_DXCC,
        ra: dxcc,
    };
};

// Receivers. km is the distance from the sender, band is where they usually hear you.
const RECEIVERS = [
    {
        call: "W6DEF",
        km: 140,
        band: "20M",
        lat: 38.58,
        lon: -121.49,
        grid: "CM98GN",
        cc: "US",
        itu: 6,
        cq: 3,
    },
    {
        call: "K7PDX",
        km: 850,
        band: "20M",
        lat: 45.52,
        lon: -122.68,
        grid: "CN85PM",
        cc: "US",
        itu: 6,
        cq: 3,
    },
    {
        call: "W7SLC",
        km: 960,
        band: "20M",
        lat: 40.76,
        lon: -111.89,
        grid: "DN40BS",
        cc: "US",
        itu: 6,
        cq: 4,
    },
    {
        call: "K7PHX",
        km: 1050,
        band: "20M",
        lat: 33.45,
        lon: -112.07,
        grid: "DM33WK",
        cc: "US",
        itu: 6,
        cq: 3,
    },
    {
        call: "W7GJ",
        km: 1130,
        band: "20M",
        lat: 47.61,
        lon: -122.33,
        grid: "CN87UO",
        cc: "US",
        itu: 6,
        cq: 3,
    },
    {
        call: "VE7DLX",
        km: 1310,
        band: "20M",
        lat: 49.28,
        lon: -123.12,
        grid: "CN89KG",
        cc: "CA",
        itu: 2,
        cq: 3,
    },
    {
        call: "AC0DEN",
        km: 1550,
        band: "20M",
        lat: 39.74,
        lon: -104.99,
        grid: "DM79MR",
        cc: "US",
        itu: 7,
        cq: 4,
    },
    {
        call: "W5QY",
        km: 2400,
        band: "20M",
        lat: 32.78,
        lon: -96.8,
        grid: "EM12OS",
        cc: "US",
        itu: 7,
        cq: 4,
    },
    {
        call: "XE2YY",
        km: 2500,
        band: "10M",
        lat: 25.69,
        lon: -100.32,
        grid: "DL95UQ",
        cc: "MX",
        itu: 10,
        cq: 6,
    },
    {
        call: "K9ABC",
        km: 2960,
        band: "20M",
        lat: 41.88,
        lon: -87.63,
        grid: "EN61FV",
        cc: "US",
        itu: 7,
        cq: 4,
    },
    {
        call: "KL7ABC",
        km: 3200,
        band: "20M",
        lat: 61.22,
        lon: -149.9,
        grid: "BP51BF",
        cc: "US",
        itu: 1,
        cq: 1,
    },
    {
        call: "KH6BZF",
        km: 3900,
        band: "20M",
        lat: 21.31,
        lon: -157.86,
        grid: "BL11BH",
        cc: "US",
        itu: 61,
        cq: 31,
    },
    {
        call: "W4MIA",
        km: 4150,
        band: "20M",
        lat: 25.76,
        lon: -80.19,
        grid: "EL95SS",
        cc: "US",
        itu: 8,
        cq: 5,
    },
    {
        call: "N1ABC",
        km: 4300,
        band: "20M",
        lat: 42.36,
        lon: -71.06,
        grid: "FN42LI",
        cc: "US",
        itu: 8,
        cq: 5,
    },
    {
        call: "JH1GEN",
        km: 8300,
        band: "17M",
        lat: 35.68,
        lon: 139.69,
        grid: "PM95UQ",
        cc: "JP",
        itu: 45,
        cq: 25,
    },
    {
        call: "G4ABC",
        km: 8600,
        band: "20M",
        lat: 51.51,
        lon: -0.13,
        grid: "IO91WM",
        cc: "GB",
        itu: 27,
        cq: 14,
    },
    {
        call: "HL1ABC",
        km: 9000,
        band: "17M",
        lat: 37.57,
        lon: 126.98,
        grid: "PM37NN",
        cc: "KR",
        itu: 44,
        cq: 25,
    },
    {
        call: "DL1ABC",
        km: 9120,
        band: "20M",
        lat: 50.11,
        lon: 8.68,
        grid: "JO40IC",
        cc: "DE",
        itu: 28,
        cq: 14,
    },
    {
        call: "I0ABC",
        km: 9950,
        band: "20M",
        lat: 41.9,
        lon: 12.5,
        grid: "JN61FV",
        cc: "IT",
        itu: 28,
        cq: 15,
    },
    {
        call: "ZL2BCD",
        km: 10500,
        band: "15M",
        lat: -36.85,
        lon: 174.76,
        grid: "RF73JD",
        cc: "NZ",
        itu: 60,
        cq: 32,
    },
    {
        call: "PY2ABC",
        km: 10500,
        band: "17M",
        lat: -23.55,
        lon: -46.63,
        grid: "GG66QK",
        cc: "BR",
        itu: 15,
        cq: 11,
    },
    {
        call: "VK2XYZ",
        km: 11940,
        band: "15M",
        lat: -33.87,
        lon: 151.21,
        grid: "QF56OD",
        cc: "AU",
        itu: 59,
        cq: 30,
    },
    {
        call: "VK3DEF",
        km: 12700,
        band: "15M",
        lat: -37.81,
        lon: 144.96,
        grid: "QF22LE",
        cc: "AU",
        itu: 59,
        cq: 30,
    },
]; // already sorted by distance

const FT8_BASE = {
    "20M": 14074000,
    "17M": 18100000,
    "15M": 21074000,
    "10M": 28074000,
};
const FT4_BASE = {
    "20M": 14080000,
    "17M": 18104000,
    "15M": 21140000,
    "10M": 28180000,
};

// small seeded random number generator (mulberry32)
const makeRng = (seed) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const buildOlder = () => {
    const rng = makeRng(7);
    const raw = [];

    // minutes 29 down to 4 ago (the hand-written spots cover the last ~3.5 min)
    for (let m = 29; m >= 4; m--) {
        const openness = (29 - m) / 29; // 0 = 30 min ago, 1 = now
        const count = 2 + Math.floor(openness * 5) + Math.floor(rng() * 3);
        const reach = Math.floor(RECEIVERS.length * (0.35 + 0.65 * openness));

        for (let j = 0; j < count; j++) {
            // mostly nearby stations, now and then a far one
            const far = rng() < 0.08;
            const idx = far
                ? Math.floor(reach * (0.7 + 0.3 * rng()))
                : Math.floor(Math.pow(rng(), 1.5) * (reach + 1));
            const rx = RECEIVERS[Math.min(idx, reach)];

            const snr = Math.max(
                MIN_SNR,
                Math.min(
                    12,
                    Math.round(
                        6 - rx.km / 700 + 3 * openness + (rng() * 12 - 6),
                    ),
                ),
            );
            const mode = rng() < 0.2 ? "FT4" : "FT8";
            const base = mode === "FT8" ? FT8_BASE[rx.band] : FT4_BASE[rx.band];

            raw.push({
                ago: m * 60 + rng() * 60, // seconds ago
                rx,
                snr,
                mode,
                frequency: base + Math.floor(rng() * 3000),
            });
        }
    }

    raw.sort((a, b) => b.ago - a.ago); // oldest first

    return raw.map((r, i) =>
        toData({
            sequence: i + 1,
            date: new Date(NOW - Math.round(r.ago) * SECOND),
            mode: r.mode,
            band: r.rx.band,
            frequency: r.frequency,
            snr: r.snr,
            call: r.rx.call,
            grid: r.rx.grid,
            dxcc: DXCC[r.rx.cc],
        }),
    );
};

const OLDER = buildOlder();

// ---- your spots (dates and sequence numbers now relative) -------------------
// [time, mode, band, frequency, receiver call, snr, receiver grid, receiver dxcc]

const HAND_SPOTS = [
    [
        "2026-11-12T18:42:15Z",
        "FT8",
        "23CM",
        1296065000,
        "VE7DLX",
        8,
        "CN89KG",
        DXCC.CA,
    ],
    [
        "2026-11-12T18:42:30Z",
        "FT8",
        "20M",
        14076810,
        "W7GJ",
        -3,
        "CN87UO",
        DXCC.US,
    ],
    [
        "2026-11-12T18:42:45Z",
        "FT8",
        "20M",
        14074960,
        "KH6BZF",
        0,
        "BL11BH",
        110,
    ],
    [
        "2026-11-12T18:43:00Z",
        "FT8",
        "20M",
        14077350,
        "W5QY",
        -15,
        "EM12OS",
        DXCC.US,
    ],
    [
        "2026-11-12T18:43:07Z",
        "FT4",
        "15M",
        21141800,
        "VK3DEF",
        -5,
        "QF22LE",
        DXCC.AU,
    ],
    [
        "2026-11-12T18:43:15Z",
        "FT8",
        "20M",
        14075870,
        "N1ABC",
        -19,
        "FN42LI",
        DXCC.US,
    ],
    [
        "2026-11-12T18:43:30Z",
        "FT8",
        "17M",
        18101640,
        "JH1GEN",
        -21,
        "PM95UQ",
        DXCC.JP,
    ],
    [
        "2026-11-12T18:43:45Z",
        "FT8",
        "15M",
        21076100,
        "ZL2BCD",
        -16,
        "RF73JD",
        DXCC.NZ,
    ],
    [
        "2026-11-12T18:44:00Z",
        "FT8",
        "20M",
        14075500,
        "DL1ABC",
        -22,
        "JO40IC",
        DXCC.DE,
    ],
    [
        "2026-11-12T18:44:15Z",
        "FT8",
        "10M",
        28076240,
        "XE2YY",
        -9,
        "DL95UQ",
        DXCC.MX,
    ],
    [
        "2026-11-12T18:44:22Z",
        "FT4",
        "17M",
        18105200,
        "PY2ABC",
        -14,
        "GG66QK",
        DXCC.BR,
    ],
    [
        "2026-11-12T18:44:30Z",
        "FT8",
        "20M",
        14078200,
        "G4ABC",
        -23,
        "IO91WM",
        DXCC.GB,
    ],
    ["2026-11-12T18:44:45Z", "FT8", "20M", 14074680, "KL7ABC", -6, "BP51BF", 6],
    [
        "2026-11-12T18:45:00Z",
        "FT8",
        "20M",
        14076020,
        "AC0DEN",
        2,
        "DM79MR",
        DXCC.US,
    ],
    [
        "2026-11-12T18:45:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        -4,
        "CM98GN",
        DXCC.US,
    ],
    [
        "2026-11-12T18:46:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        -12,
        "CM98GN",
        DXCC.US,
    ],
    [
        "2026-11-12T18:47:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        0,
        "CM98GN",
        DXCC.US,
    ],
    [
        "2026-11-12T18:48:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        3,
        "CM98GN",
        DXCC.US,
    ],
    [
        "2026-11-12T18:49:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        -24,
        "CM98GN",
        DXCC.US,
    ],
    [
        "2026-11-12T18:40:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        -8,
        "CM98GN",
        DXCC.US,
    ],
    [
        "2026-11-12T18:41:07Z",
        "FT4",
        "20M",
        14080900,
        "W6DEF",
        8,
        "CM98GN",
        DXCC.US,
    ],
].map(([iso, mode, band, frequency, call, snr, grid, dxcc], i) =>
    toData({
        sequence: OLDER.length + i + 1,
        date: at(iso),
        mode,
        band,
        frequency,
        snr,
        call,
        grid,
        dxcc,
    }),
);

// ---- spots matching the WSJT-X test recording (210703_133430.wav) -----------
// So TX and RX spots can be paired. F5RXL, EA2BFM and DL8YHR are calling CQ
// in the recording. HA0DU, EA3AGB and HA5WA call K1JT, so show as responses
// when "My Call" in WSJT-X is set to K1JT.
// [seconds ago, receiver call, snr, receiver grid, receiver dxcc]

const WSJTX_TEST_SPOTS = [
    [55, "F5RXL", -14, "IN94", 227],
    [50, "EA2BFM", -7, "IN83", 281],
    [45, "DL8YHR", -19, "JO41", DXCC.DE],
    [40, "HA0DU", -11, "KN07", 239],
    [35, "EA3AGB", -15, "JN11", 281],
    [30, "HA5WA", -3, "JN97", 239],
].map(([ago, call, snr, grid, dxcc], i) =>
    toData({
        sequence: OLDER.length + HAND_SPOTS.length + i + 1,
        date: new Date(NOW - ago * SECOND),
        mode: "FT8",
        band: "20M",
        frequency: 14074500 + i * 300,
        snr,
        call,
        grid,
        dxcc,
    }),
);

//newest first, the same as live spots. Run through addTxSpots like live
//ones, so only the latest from each receiver on each band is kept (table rows
//and selection are keyed on receiver and band)
export const MOCK_TX_SPOTS = addTxSpots(
    [...OLDER, ...HAND_SPOTS, ...WSJTX_TEST_SPOTS].map((data) =>
        Spot.fromData(data, ADD_SPOT_JITTER),
    ),
    [],
    TX_LIMIT,
);

// ---- RX spots: stations we have heard ---------------------------------------
// The other way round from the spots above: they are the sender and we are the
// receiver, and snr is how well we hear them. As from PSK Reporter, there is
// one for each station on each band. Some are also in the spots above on the
// same band, so they pair up; the rest we hear but they don't hear us.
// [seconds ago, call, band, mode, snr, grid, dxcc]

const toRxData = (values) => {
    const data = toData(values);
    return {
        ...data,
        sc: data.rc,
        sl: data.rl,
        sa: data.ra,
        rc: data.sc,
        rl: data.sl,
        ra: data.sa,
    };
};

const RX_SPOTS = [
    [25, "W6DEF", "20M", "FT4", 6, "CM98GN", DXCC.US],
    [70, "W7GJ", "20M", "FT8", -7, "CN87UO", DXCC.US],
    [110, "KH6BZF", "20M", "FT8", -9, "BL11BH", 110],
    [160, "JH1GEN", "17M", "FT8", -17, "PM95UQ", DXCC.JP],
    [210, "XE2YY", "10M", "FT8", -5, "DL95UQ", DXCC.MX],
    [300, "VK3DEF", "15M", "FT4", -12, "QF22LE", DXCC.AU],
    [420, "DL1ABC", "20M", "FT8", -18, "JO40IC", DXCC.DE],
    //RX only
    [45, "W0XYZ", "20M", "FT8", -2, "EN34", DXCC.US],
    [95, "EA4ABC", "20M", "FT8", -20, "IN80", 281],
    [250, "LU1ABC", "15M", "FT8", -15, "GF05", 100],
    [600, "ZS6ABC", "17M", "FT8", -21, "KG33", 462],
    [900, "W6DEF", "40M", "FT8", 10, "CM98GN", DXCC.US],
    [1500, "JA7XYZ", "20M", "FT8", -23, "QM08", DXCC.JP],
].map(([ago, call, band, mode, snr, grid, dxcc], i) =>
    toRxData({
        sequence:
            OLDER.length + HAND_SPOTS.length + WSJTX_TEST_SPOTS.length + i + 1,
        date: new Date(NOW - ago * SECOND),
        mode,
        band,
        frequency: (mode === "FT8" ? FT8_BASE : FT4_BASE)[band] ?? 7074000,
        snr,
        call,
        grid,
        dxcc,
    }),
);

//newest first
export const MOCK_RX_SPOTS = RX_SPOTS.map((data) => Spot.fromData(data)).sort(
    (a, b) => b.date - a.date,
);
