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

import { Group, Text } from "@mantine/core";
import { SPOT_TYPE_INFO } from "@/enums/SpotType";
import { useTick } from "@/hooks/useTick";
import { shortAge } from "@/utils/tableRows";
import { SPOT_TYPE_COLORS } from "@/screens/dashboard/map/config";
import { TypeIcon } from "@/screens/dashboard/map/TypeIcon";

//only this rerenders on each tick, not the table
const Age = ({ date }) => shortAge(date, useTick());

//under the callsign: what the row is, and how old
export const TypeLine = ({ type, dx, date }) => (
    <Group gap={4} wrap="nowrap">
        <TypeIcon type={type} dx={dx} size={0.55} />
        <Text
            size="xs"
            fw={600}
            c={SPOT_TYPE_COLORS[type]}
            style={{ whiteSpace: "nowrap" }}
        >
            {SPOT_TYPE_INFO[type].name}
            {dx && " DX"} · <Age date={date} />
        </Text>
    </Group>
);
