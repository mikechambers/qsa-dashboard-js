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

import { Paper, Text } from "@mantine/core";
import { SHARE_CREDIT } from "@/consts/config";

//the caption along the bottom of a shared map picture (see shareCaption).
//It is never seen on screen: data-share-only keeps it hidden, and captureMap
//shows it in the picture. caption is { title, details }, or undefined when no
//picture is being taken. attribution is the map's credit line, which the
//picture shows here in place of the map's own
export const ShareBanner = ({ caption, attribution }) => {
    if (!caption) return null;

    return (
        <div
            data-share-only
            style={{
                display: "none",
                position: "absolute",
                left: 10,
                right: 10,
                bottom: 10,
                zIndex: 2,
            }}
        >
            <Paper withBorder radius="md" shadow="xl" px="md" py="sm">
                <Text size="sm" fw={700}>
                    {caption.title}
                </Text>
                <Text size="sm" c="dimmed">
                    {caption.details.join(" · ")}
                </Text>
                <Text size="xs" c="dimmed" mt={4}>
                    {[SHARE_CREDIT, attribution].filter(Boolean).join(" · ")}
                </Text>
            </Paper>
        </div>
    );
};
