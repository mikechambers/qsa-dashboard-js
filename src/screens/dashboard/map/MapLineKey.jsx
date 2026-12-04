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

import { Group, Paper, Text } from "@mantine/core";
import { useWsjtx } from "@/contexts/WsjtxContext";
import {
    CALLING_LINE_DASHES,
    CALLING_LINE_WIDTH,
    RX_SPOT_LINE_COLOR,
    WORKING_LINE_WIDTH,
} from "./config";

//dashes are in multiples of the line width, as on the map, so the key matches
const LineKey = ({ label, width, dashes }) => (
    <Group gap={4} wrap="nowrap">
        <svg width="24" height="6" aria-hidden="true">
            <path
                d="M2 3H22"
                stroke={RX_SPOT_LINE_COLOR}
                strokeWidth={width}
                strokeDasharray={dashes?.map((d) => d * width).join(" ")}
                strokeLinecap="round"
            />
        </svg>
        <Text size="xs">{label}</Text>
    </Group>
);

//what the lines to stations mean. Only on desktop
export const MapLineKey = () => {
    const { available } = useWsjtx();

    if (!available) return null;

    return (
        <Paper
            withBorder
            radius="md"
            px={8}
            py={4}
            pos="absolute"
            left={52}
            bottom={10}
            style={{ zIndex: 1 }}
            //a picture of the map has its caption here
            data-share-hide
        >
            <Group gap={10} wrap="nowrap">
                <LineKey
                    label="Calling you"
                    width={CALLING_LINE_WIDTH}
                    dashes={CALLING_LINE_DASHES}
                />
                <LineKey label="Working" width={WORKING_LINE_WIDTH} />
            </Group>
        </Paper>
    );
};
