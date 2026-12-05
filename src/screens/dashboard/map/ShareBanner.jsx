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
import { SignalColor } from "@/enums/SignalColor";
import { BandBadge } from "@/screens/dashboard/spots/BandBadge";
import { CallsignField } from "@/screens/dashboard/spots/CallsignField";
import { SPOT_TYPE_COLORS } from "./config";
import classes from "./SpotPopup.module.css";

const MONO = "var(--mantine-font-family-monospace)";

//the app's credit, at the bottom
const CREDIT = `QSA Dashboard · ${new URL(APP_URL).host}`;

//a small grey label over a value
const Label = ({ children }) => (
    <Text size="xs" fw={600} c="dimmed" tt="uppercase" lts="0.05em">
        {children}
    </Text>
);

//a value with its unit, like 367 km
const Value = ({ value, unit }) => (
    <Text ff={MONO} fz={20} fw={600} lh={1.2}>
        {value}
        {unit && (
            <Text span ff={MONO} size="sm" c="dimmed">
                {` ${unit}`}
            </Text>
        )}
    </Text>
);

//a bar in a report's signal color. Every value has its space, so their
//labels line up
const Bar = ({ snr }) => (
    <div
        style={{
            height: 4,
            borderRadius: 2,
            background:
                snr === undefined
                    ? "transparent"
                    : SignalColor.getColorForSNR(snr),
        }}
    />
);

//one of the labelled values (see getShareCaption): a band and mode, a
//report with a bar in its signal color, or a value with an optional callsign
const Stat = ({ stat }) => {
    if (stat.band || stat.mode) {
        return (
            <Stack gap={4}>
                <Label>{stat.label}</Label>
                <Group gap="xs" wrap="nowrap">
                    {stat.band && <BandBadge band={stat.band} />}
                    {stat.mode && (
                        <Text size="sm" fw={600}>
                            {stat.mode}
                        </Text>
                    )}
                    {stat.frequency && (
                        <Text size="sm" ff={MONO} c="dimmed">
                            {`${stat.frequency} MHz`}
                        </Text>
                    )}
                </Group>
                <Bar />
            </Stack>
        );
    }

    return (
        <Stack gap={4} miw={stat.snr !== undefined ? 90 : undefined}>
            <Label>{stat.label}</Label>
            <Group gap="xs" wrap="nowrap" align="baseline">
                <Value value={stat.value} unit={stat.unit} />
                {stat.call && (
                    <Text size="sm" fw={600} c="blue">
                        {stat.call}
                    </Text>
                )}
            </Group>
            <Bar snr={stat.snr} />
        </Stack>
    );
};

//the caption along the bottom of a shared map picture (see shareCaption).
//It is never seen on screen: data-share-only keeps it hidden, and captureMap
//shows it in the picture. banner is the caption's banner, or undefined when
//no picture is being taken. attribution is the map's credit line, shown
//small in the footer in place of the map's own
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
                boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)",
                overflow: "hidden",
            }}
        >
            <Group
                gap="lg"
                px="lg"
                py="sm"
                align="center"
                wrap="wrap"
                rowGap="sm"
            >
                <Stack gap={2}>
                    <Group gap="xs" wrap="nowrap">
                        {banner.tag && (
                            <span
                                className={classes.typeTag}
                                style={{
                                    background: SPOT_TYPE_COLORS[banner.type],
                                }}
                            >
                                {banner.tag}
                            </span>
                        )}
                        <CallsignField
                            callsign={banner.call}
                            size="xl"
                            clickable={false}
                        />
                    </Group>
                    {banner.subtitle && (
                        <Text size="sm" c="dimmed">
                            {banner.subtitle}
                        </Text>
                    )}
                </Stack>

                <div
                    style={{
                        width: 1,
                        alignSelf: "stretch",
                        background: "var(--mantine-color-default-border)",
                    }}
                />

                {banner.stats.map((stat) => (
                    <Stat key={stat.label} stat={stat} />
                ))}

                {banner.date && (
                    <Stack gap={2} align="flex-end" ml="auto">
                        <Text size="sm" fw={600}>
                            {banner.date}
                        </Text>
                        <Text size="sm" ff={MONO} c="dimmed">
                            {banner.time}
                        </Text>
                    </Stack>
                )}
            </Group>

            <Group
                justify="space-between"
                gap="md"
                px="lg"
                py={6}
                style={{
                    borderTop: "1px solid var(--mantine-color-default-border)",
                    background: "var(--mantine-color-default-hover)",
                }}
            >
                <Text size="xs" fw={600} c="dimmed">
                    {CREDIT}
                </Text>
                {attribution && (
                    <Text fz={10} c="dimmed">
                        {attribution}
                    </Text>
                )}
            </Group>
        </div>
    );
};
