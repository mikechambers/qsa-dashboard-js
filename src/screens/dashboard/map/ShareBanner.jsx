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

import { Stack, Text } from "@mantine/core";
import { APP_URL } from "@/consts/config";
import { SignalColor } from "@/enums/SignalColor";

//the app's site, under its name at the right
const HOST = new URL(APP_URL).host;

//the look of the caption's pod
const POD_STYLE = {
    display: "flex",
    alignItems: "center",
    background: "var(--mantine-color-body)",
    border: "1px solid var(--mantine-color-default-border)",
    borderRadius: 8,
    boxShadow: "0 6px 18px rgba(0, 0, 0, 0.12)",
};

//the caption at the bottom right of a shared map picture (see shareCaption):
//the app's name and site in a pod that is only as wide as it needs. It is never
//seen on screen: data-share-only keeps it hidden, and captureMap shows it in
//the picture. banner is the caption's banner, or undefined when no picture is
//being taken; only whether it is set is used now. attribution is the map's credit line, shown small
//under the app's pod in place of the map's own
export const ShareBanner = ({ banner, attribution }) => {
    if (!banner) return null;

    return (
        //captureMap shows this with display: block, so the layout is in the
        //div inside it
        <div
            data-share-only
            style={{
                display: "none",
                position: "absolute",
                left: 16,
                right: 16,
                bottom: 16,
                zIndex: 2,
            }}
        >
            <div
                style={{
                    display: "flex",
                    alignItems: "stretch",
                    justifyContent: "flex-end",
                }}
            >
                {/* the app's name and site, with a green bar like the strong
                    signal color, and the map credit under the pod */}
                <div
                    style={{
                        ...POD_STYLE,
                        position: "relative",
                        gap: 12,
                        padding: "8px 16px 8px 12px",
                    }}
                >
                    <div
                        style={{
                            alignSelf: "stretch",
                            width: 4,
                            minHeight: 28,
                            borderRadius: 2,
                            background: SignalColor.getColor(
                                SignalColor.STRONG,
                            ),
                        }}
                    />
                    <Stack gap={2} align="flex-end">
                        <Text fz={12} fw={600} lh={1.2}>
                            QSA Dashboard
                        </Text>
                        <Text fz={10} c="dimmed" lh={1.2}>
                            {HOST}
                        </Text>
                    </Stack>
                    {attribution && (
                        <Text
                            fz={9}
                            c="dimmed"
                            style={{
                                position: "absolute",
                                top: "100%",
                                right: 4,
                                marginTop: 2,
                                whiteSpace: "nowrap",
                            }}
                        >
                            {attribution}
                        </Text>
                    )}
                </div>
            </div>
        </div>
    );
};
