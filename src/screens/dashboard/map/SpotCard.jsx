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

import { ActionIcon, Group, Stack, Text } from "@mantine/core";
import { IconPinFilled } from "@tabler/icons-react";
import { SPOT_TYPE_INFO, SpotType } from "@/enums/SpotType";
import { getCSSColorForSNR } from "@/utils/view";

import { BandBadge } from "@/screens/dashboard/spots/BandBadge";
import { ModeBadge } from "@/screens/dashboard/spots/ModeBadge";
import { CallsignField } from "@/screens/dashboard/spots/CallsignField";
import { SPOT_TYPE_COLORS } from "./config";

import classes from "./SpotPopup.module.css";

const UNKNOWN_COLOR = "var(--mantine-color-default-border)";
const signalColor = (report) =>
    report ? getCSSColorForSNR(report.snr) : UNKNOWN_COLOR;

const formatSNR = (report) => {
    if (!report) return "—";
    return report.snr > 0 ? `+${report.snr}` : `${report.snr}`;
};

//bar down the left side. Top is how they hear you, bottom how you hear them
const SignalBar = ({ theyHearYou, youHearThem }) => (
    <div className={classes.bar}>
        <div style={{ background: signalColor(theyHearYou) }} />
        <div style={{ background: signalColor(youHearThem) }} />
    </div>
);

const SignalBlock = ({ label, report }) => (
    <div className={classes.signal}>
        <Text size="xs" c="dimmed" tt="uppercase" className={classes.tileLabel}>
            {label}
        </Text>
        <Text fz={24} fw={700} lh={1.3}>
            {formatSNR(report)}
            {report && (
                <Text span size="xs" c="dimmed" fw={500}>
                    {" "}
                    dB
                </Text>
            )}
        </Text>
        <div
            className={classes.signalLine}
            style={{ background: signalColor(report) }}
        />
    </div>
);

//the detail card contents for a TX spot or an RX station
export const SpotCard = ({
    type,
    dx, //a CQ DX
    status, //replaces the usual phrase, e.g. "Calling you"
    typeNote, //added to the phrase, e.g. "DX" or "POTA" for CQs
    call,
    country,
    mode,
    band,
    distance, //{ d, unit }
    frequency, //MHz, formatted
    theyHearYou,
    youHearThem,
    details, //grid and zones
    time,
    note,
    age, //how long ago they called, shown at the top
    action, //e.g. the Reply button
    onUnpin, //set when the card is pinned
    open,
    toggle,
}) => {
    const { name, phrase, taggedPhrase } = SPOT_TYPE_INFO[type];

    const bar = (
        <SignalBar theyHearYou={theyHearYou} youHearThem={youHearThem} />
    );

    const typeTag = (
        <span
            className={classes.typeTag}
            style={{ background: SPOT_TYPE_COLORS[type] }}
        >
            {dx ? `${name} DX` : name}
        </span>
    );

    const unpinButton = onUnpin && (
        <ActionIcon
            variant="default"
            size="sm"
            aria-label="Unpin"
            title="Unpin"
            onClick={onUnpin}
            data-share-hide
        >
            <IconPinFilled size={14} />
        </ActionIcon>
    );

    //a pinned station card needs the room for the pin button. A TX spot or QSO
    //keeps its badges, as its band and mode aren't shown anywhere else
    const showBadges =
        !onUnpin || type === SpotType.TX || type === SpotType.QSO;

    //collapsed: the essentials on one line
    if (!open) {
        return (
            <div className={classes.card}>
                {bar}
                <Group justify="space-between" wrap="nowrap" gap="xs">
                    <Group gap="xs" wrap="nowrap">
                        {typeTag}
                        <CallsignField callsign={call} />
                    </Group>
                    <Group gap="xs" wrap="nowrap">
                        <Text
                            size="sm"
                            c="dimmed"
                            style={{ whiteSpace: "nowrap" }}
                            title="↑ they hear you · ↓ you hear them"
                        >
                            {`↑ ${formatSNR(theyHearYou)} · ↓ ${formatSNR(youHearThem)} dB`}
                        </Text>
                        {unpinButton}
                        {toggle}
                    </Group>
                </Group>
            </div>
        );
    }

    let usualPhrase = typeNote ? (taggedPhrase ?? phrase) : phrase;
    //short, to fit beside the longer tag
    if (dx) usualPhrase = "Distant stations";
    const description = [status ?? usualPhrase, typeNote]
        .filter(Boolean)
        .join(" · ");

    return (
        <div className={classes.card}>
            {bar}

            {/* if there isn't room, the description is cut short, never the
                badges */}
            <Group justify="space-between" wrap="nowrap" gap={6}>
                <Group gap={6} wrap="nowrap" style={{ minWidth: 0 }}>
                    {typeTag}
                    <Text size="xs" c="dimmed" truncate title={description}>
                        {description}
                    </Text>
                </Group>
                <Group gap={4} wrap="nowrap" style={{ flexShrink: 0 }}>
                    {showBadges && (
                        <>
                            {mode && <ModeBadge mode={mode} />}
                            {band && <BandBadge band={band} />}
                        </>
                    )}
                    {unpinButton}
                    {toggle}
                </Group>
            </Group>

            <Group gap={8} mt={6} align="baseline" wrap="nowrap">
                <CallsignField callsign={call} size="xl" />
                <Text size="sm" c="dimmed" truncate style={{ flex: 1 }}>
                    {country}
                </Text>
                {age && (
                    <Text size="sm" fw={700} style={{ whiteSpace: "nowrap" }}>
                        {age}
                    </Text>
                )}
            </Group>

            <div className={classes.signals}>
                <SignalBlock label="They hear you" report={theyHearYou} />
                <SignalBlock label="You hear them" report={youHearThem} />
            </div>

            <Stack gap={4} mt={8}>
                <Group
                    justify="space-between"
                    wrap="nowrap"
                    className={classes.facts}
                >
                    <Text size="sm">
                        <b>{distance?.d ?? "-"}</b> {distance?.unit}
                    </Text>
                    {frequency && (
                        <Text size="sm">
                            <b>{frequency}</b> MHz
                        </Text>
                    )}
                </Group>
                <Group justify="space-between" wrap="nowrap" gap="xs">
                    <Text size="xs" c="dimmed">
                        {details}
                    </Text>
                    <Text size="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
                        {time}
                    </Text>
                </Group>
                {/* 
                {note && (
                    <Text size="xs" c="dimmed">
                        {note}
                    </Text>
                )}
                    */}
            </Stack>

            {action}
        </div>
    );
};
