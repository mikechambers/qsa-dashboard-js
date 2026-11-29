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

import { useState } from "react";
import { PodBase } from "./PodBase";
import { formatHMS } from "@/utils/view";
import { timeAgo } from "@/utils/date";
import { useTick } from "@/hooks/useTick";
import { Tooltip } from "@mantine/core";

//outside the component, so the session carries on when the summary is
//collapsed. On a whole second, so it counts up with the clock
let sessionStart = null;

const startOfSecond = () => Math.floor(Date.now() / 1000) * 1000;

export const ElapsedTimePod = ({ mostRecentTxSpot, compact }) => {
    const now = useTick();
    //rerenders straight away on a reset, without waiting for the next tick
    const [, setResets] = useState(0);

    sessionStart ??= startOfSecond();
    const seconds = Math.max(0, Math.floor((now - sessionStart) / 1000));

    const subvalue = mostRecentTxSpot
        ? `last TX spot ${timeAgo(mostRecentTxSpot.date)}`
        : "";

    const onClick = () => {
        sessionStart = startOfSecond();
        setResets((n) => n + 1);
    };

    const f = formatHMS(seconds);

    //on one line there is only room for the time, so the rest is on hover
    if (compact) {
        const last = subvalue ? `${subvalue}. ` : "";

        return (
            <PodBase
                value={f}
                title={`${last}Click to reset`}
                useMonospace={true}
                onClick={onClick}
                compact
            />
        );
    }

    return (
        <Tooltip label="Click to reset" withArrow>
            <span>
                <PodBase
                    label="Session"
                    value={f}
                    subvalue={subvalue}
                    useMonospace={true}
                    onClick={onClick}
                />
            </span>
        </Tooltip>
    );
};
