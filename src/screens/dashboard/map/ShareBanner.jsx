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

import { Group, Stack, Text } from "@mantine/core";
import { APP_URL } from "@/consts/config";

//the app's site, under its name at the right
const HOST = new URL(APP_URL).host;

//the slim caption along the bottom of a shared map picture (see
//shareCaption), beside the detail card. It is never seen on screen:
//data-share-only keeps it hidden, and captureMap shows it in the picture.
//banner is { title, text } from the caption, or undefined when no picture is
//being taken. attribution is the map's credit line, shown small in place of
//the map's own
export const ShareBanner = ({ banner, attribution }) => {
    if (!banner) return null;

    return (
        <div
            data-share-only
            style={{
                display: "none",
                position: "absolute",
                left: 16,
                right: 16,
                bottom: 16,
                zIndex: 2,
                background: "var(--mantine-color-body)",
                border: "1px solid var(--mantine-color-default-border)",
                borderRadius: 8,
                boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
            }}
        >
            <Group gap="md" px="md" py={9} wrap="wrap" rowGap={4}>
                <Text size="sm" fw={700}>
                    {banner.title.map((part, i) => (
                        <Text
                            key={i}
                            span
                            inherit
                            //the same color as the callsign on the detail card
                            c={
                                part.call
                                    ? "var(--mantine-color-anchor)"
                                    : undefined
                            }
                        >
                            {part.text}
                        </Text>
                    ))}
                </Text>
                {banner.text && (
                    <Text size="sm" c="dimmed">
                        {banner.text}
                    </Text>
                )}
                {/* the app's name, with its site and the map credit under it */}
                <Stack gap={2} ml="auto" align="flex-end">
                    <Text size="sm" fw={700}>
                        QSA Dashboard
                    </Text>
                    <Text fz={10} c="dimmed">
                        {[HOST, attribution].filter(Boolean).join(" · ")}
                    </Text>
                </Stack>
            </Group>
        </div>
    );
};
