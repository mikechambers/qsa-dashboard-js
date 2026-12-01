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

import { Text, Group } from "@mantine/core";
import { SNRBar } from "@/screens/dashboard/spots/SNRBar";

//arrow shows whose report it is, where the table mixes both
export const SNRCell = ({ snr, arrow }) => {
    return (
        <Group gap={4} justify="flex-end" wrap="nowrap" p={0}>
            {arrow && (
                <Text
                    size="sm"
                    c="dimmed"
                    title={arrow === "↑" ? "They hear you" : "You hear them"}
                >
                    {arrow}
                </Text>
            )}
            <SNRBar snr={snr} />
            <Text
                size="sm"
                ta="right"
                miw="44"
                style={{ fontVariantNumeric: "tabular-nums" }}
            >
                {snr}{" "}
                <Text span size="xs" c="dimmed" fw={500}>
                    dB
                </Text>
            </Text>
        </Group>
    );
};
