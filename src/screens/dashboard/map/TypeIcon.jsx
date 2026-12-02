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

import { SpotType } from "@/enums/SpotType";
import { QsoMark } from "@/enums/QsoMark";
import { SPOT_TYPE_COLORS } from "./config";
import { getRxSpotIconURL } from "./rxSpotIcons";

//the map symbol for a type, for use in buttons. A QSO is a diamond, in the
//QSO color rather than a signal color. mark is a QSO's QsoMark (see
//getQsoMark): a dot for one logged this session, a + for one in a new square
//or zone, like on the map. newGrid marks a CQ from a grid not in the log, with
//a + in its pin
export const TypeIcon = ({ type, dx, mark, newGrid, size = 1 }) =>
    type === SpotType.QSO ? (
        <svg
            width={16 * size}
            height={16 * size}
            viewBox="0 0 16 16"
            aria-hidden="true"
            style={{ flexShrink: 0 }}
        >
            <rect
                x="3"
                y="3"
                width="10"
                height="10"
                rx="1.5"
                transform="rotate(45 8 8)"
                fill={SPOT_TYPE_COLORS[type]}
            />
            {mark === QsoMark.SESSION && (
                <circle cx="8" cy="8" r="2.2" fill="white" />
            )}
            {mark === QsoMark.NEW_REGION && (
                <path
                    d="M5 8H11M8 5V11"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            )}
        </svg>
    ) : type === SpotType.TX ? (
        <svg
            width={16 * size}
            height={16 * size}
            viewBox="0 0 16 16"
            aria-hidden="true"
            //don't let a narrow row squeeze it away
            style={{ flexShrink: 0 }}
        >
            <circle cx="8" cy="8" r="7" fill={SPOT_TYPE_COLORS[type]} />
        </svg>
    ) : (
        <img
            src={getRxSpotIconURL(type, undefined, dx, newGrid)}
            alt=""
            width={20 * size}
            height={25 * size}
            style={{ flexShrink: 0 }}
        />
    );
