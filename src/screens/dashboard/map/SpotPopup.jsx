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

import { ActionIcon, Group, Text } from "@mantine/core";
import { IconChevronDown, IconChevronUp } from "@tabler/icons-react";

import { useSettings } from "@/contexts/SettingsContext";
import { useSpotData } from "@/contexts/SpotDataContext";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { SpotType } from "@/enums/SpotType";
import { useShownRxSpotStatuses } from "@/hooks/useFilteredRxSpotStatuses";
import { useRxSpots } from "@/hooks/useRxSpots";
import { getTheyHearYou, getYouHearThem } from "@/utils/signalReports";
import {
    convertAndFormatDistance,
    formatFrequency,
    formatTime,
} from "@/utils/view";
import { spotRow, rxSpotStatusRow, qsoRow } from "@/utils/tableRows";
import { getQsoId } from "@/utils/selection";
import { useTypeFilter } from "@/hooks/useTypeFilter";
import { getShortTimeZoneName, timeAgo } from "@/utils/date";

import { ReplyButton } from "./ReplyButton";
import { SpotCard } from "./SpotCard";

import classes from "./SpotPopup.module.css";
import { ReportSource } from "@/enums/ReportSource";

const formatDetails = (grid, dxcc) =>
    [
        grid,
        dxcc?.ituZone != null && `ITU ${dxcc.ituZone}`,
        dxcc?.cqZone != null && `CQ ${dxcc.cqZone}`,
    ]
        .filter(Boolean)
        .join(" · ");

const formatClock = (date, timeMode) =>
    `${formatTime(date, timeMode)} ${getShortTimeZoneName(timeMode)}`;

const formatWhen = (date, timeMode) => {
    const time = formatClock(date, timeMode);
    const ago = timeAgo(date);

    return ago ? `${time} · ${ago}` : time;
};

//where the report of our signal came from, and how old it is
const reportNote = (report) => {
    if (!report) return "No report of your signal yet";

    const source =
        report.source === ReportSource.MESSAGE
            ? "their message"
            : "PSK Reporter";

    return `Their report of you: ${source}, ${timeAgo(report.date)}`;
};

//what a station heard by WSJT-X is doing, for the top of its card
const describeRxSpotStatus = ({ spot, callingYou, working }, myCall) => {
    if (working) return "Working them";
    if (callingYou) return "Calling you";
    if (myCall && spot.toCall === myCall) return "To you";
    if (spot.toCall) return `To ${spot.toCall}`;

    //CQs have their own phrase
};

//what the card shows the same way for every row (see tableRows)
const cardProps = (row, unitType) => ({
    type: row.type,
    call: row.call,
    country: row.dxcc?.shortName,
    mode: row.mode,
    band: row.band,
    distance:
        row.distance !== undefined
            ? convertAndFormatDistance(row.distance, unitType)
            : undefined,
    //"" for a row with no frequency, which the card leaves off
    frequency: formatFrequency(row.frequency),
    details: formatDetails(row.location?.grid, row.dxcc),
});

//card for an RX spot
const RxSpotCard = ({ rxSpotStatus, onUnpin, open, toggle }) => {
    const { settings } = useSettings();
    const { txSpots } = useSpotData();
    const { rxSpotLog, status } = useWsjtx();
    const { spot } = rxSpotStatus;
    const row = rxSpotStatusRow(rxSpotStatus);

    const theyHearYou = getTheyHearYou({
        call: row.call,
        band: row.band,
        rxSpots: rxSpotLog,
        txSpots,
        myCall: status?.deCall,
    });

    return (
        <SpotCard
            {...cardProps(row, settings.unitType)}
            status={describeRxSpotStatus(rxSpotStatus, status?.deCall)}
            dx={row.dx}
            //a CQ DX says so in its tag and phrase instead
            typeNote={
                row.type === SpotType.CQ && !row.dx
                    ? spot.cqModifier
                    : undefined
            }
            theyHearYou={theyHearYou}
            youHearThem={row.youHearThem}
            time={formatClock(row.date, settings.timeMode)}
            age={timeAgo(row.date)}
            note={reportNote(theyHearYou)}
            //WSJT-X only accepts replies to CQs
            action={
                row.type === SpotType.CQ && (
                    <ReplyButton
                        key={spot.senderCall}
                        spot={spot}
                        status={status}
                    />
                )
            }
            onUnpin={onUnpin}
            open={open}
            toggle={toggle}
        />
    );
};

//card for a TX spot
const TxSpotCard = ({ spot, onUnpin, open, toggle }) => {
    const { settings } = useSettings();
    const { available } = useWsjtx();
    const rxSpots = useRxSpots();

    const row = spotRow(spot);

    const youHearThem = getYouHearThem({
        call: row.call,
        band: row.band,
        rxSpots,
    });

    //without WSJT-X, all we know is what we reported to PSK Reporter
    const verb = available ? "decoded" : "reported hearing";
    const note = youHearThem
        ? `You ${verb} them ${timeAgo(youHearThem.date)}`
        : `You haven't ${verb} them`;

    return (
        <SpotCard
            {...cardProps(row, settings.unitType)}
            theyHearYou={row.theyHearYou}
            youHearThem={youHearThem}
            time={formatWhen(row.date, settings.timeMode)}
            note={note}
            onUnpin={onUnpin}
            open={open}
            toggle={toggle}
        />
    );
};

//card for a QSO from the log
const QsoCard = ({ qso, onUnpin, open, toggle }) => {
    const { settings } = useSettings();
    const row = qsoRow(qso);

    return (
        <SpotCard
            {...cardProps(row, settings.unitType)}
            theyHearYou={row.theyHearYou}
            youHearThem={row.youHearThem}
            time={formatWhen(row.date, settings.timeMode)}
            note={qso.confirmed ? "Confirmed" : "Not confirmed"}
            onUnpin={onUnpin}
            open={open}
            toggle={toggle}
        />
    );
};

//detail card, always at the top right of the map. Shows the selected TX or
//RX spot or QSO, and can be collapsed to a single line. Left out of shared
//map pictures, as their caption shows the same
export const SpotPopup = ({
    spot,
    selectedKey,
    onUnpin, //set when the selection is pinned
    open,
    onOpenChange,
}) => {
    const rxSpotStatus = useShownRxSpotStatuses().find(
        (s) => rxSpotStatusRow(s).key === selectedKey,
    );
    const { shownQsos } = useTypeFilter();
    const qsoId = getQsoId(selectedKey);
    const qso =
        qsoId === undefined ? undefined : shownQsos.find((q) => q.id === qsoId);

    const toggle = (
        <ActionIcon
            variant="default"
            size="sm"
            aria-label={open ? "Collapse spot details" : "Expand spot details"}
            title={open ? "Collapse" : "Expand"}
            onClick={() => onOpenChange(!open)}
            data-share-hide
        >
            {open ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
        </ActionIcon>
    );

    let content;
    if (qso) {
        content = (
            <QsoCard qso={qso} onUnpin={onUnpin} open={open} toggle={toggle} />
        );
    } else if (rxSpotStatus) {
        content = (
            <RxSpotCard
                rxSpotStatus={rxSpotStatus}
                onUnpin={onUnpin}
                open={open}
                toggle={toggle}
            />
        );
    } else if (spot) {
        content = (
            <TxSpotCard
                spot={spot}
                onUnpin={onUnpin}
                open={open}
                toggle={toggle}
            />
        );
    } else {
        //nothing selected yet
        content = (
            <div className={`${classes.card} ${classes.empty}`}>
                <Group justify="space-between" wrap="nowrap">
                    <Text size="sm" c="dimmed">
                        {open
                            ? "Hover or click a spot to see its details"
                            : "Spot details"}
                    </Text>
                    {toggle}
                </Group>
            </div>
        );
    }

    return (
        <div className={classes.popup} data-share-hide>
            {content}
        </div>
    );
};
