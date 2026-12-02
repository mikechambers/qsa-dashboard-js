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

import { ActionIcon, Box, Divider, Group, Paper, Tooltip } from "@mantine/core";
import { IconChevronUp } from "@tabler/icons-react";
import { PodBase } from "./PodBase";
import { useSummaryData } from "./useSummaryData";
import { useSpotData } from "@/contexts/SpotDataContext";

import { useSettings } from "@/contexts/SettingsContext";
import { useAppState } from "@/contexts/AppStateContext";
import { ElapsedTimePod } from "./ElapsedTimePod";

import { FurthestTxPod } from "./FurthestTxPod";
import { FurthestRxPod } from "./FurthestRxPod";
import { BandsPod } from "./BandsPod";
import { WsjtxPod } from "./WsjtxPod";
import { WorkingPod } from "./WorkingPod";
import { SessionQsoPod } from "./SessionQsoPod";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { ChartContainer } from "./charts/ChartContainer";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { Breakpoint } from "@/enums/Breakpoint";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import { BAND_TILE_GAP, BAND_TILE_WIDTH, POD_WIDTH } from "@/consts/config";

export const PodContainer = () => {
    const { mostRecentTxSpot, filteredTxSpots } = useSpotData();
    const { settings } = useSettings();
    const { available: wsjtxAvailable } = useWsjtx();
    const { appState, setShowPods } = useAppState();
    //phones only get the essentials: no session timer, bands or charts
    const compact = useBreakpoint() === Breakpoint.COMPACT;

    const { bandTxSpots, bandRxSpotStatuses, bandRows, summary } =
        useSummaryData();

    //width the tiles need (the tiles and gaps, plus the Paper's padding and
    //border), capped at POD_WIDTH so that with many bands they scroll instead.
    //Counts the bands of every type, so that changing the type filter doesn't
    //move the pod to another row and shift the page
    const bandCount = new Set(
        [...bandTxSpots, ...bandRxSpotStatuses.map((s) => s.spot)]
            .map((item) => item.band)
            .filter(Boolean),
    ).size;
    const bandsMinWidth = Math.min(
        Math.max(bandCount, 1) * (BAND_TILE_WIDTH + BAND_TILE_GAP) + 20,
        POD_WIDTH,
    );

    const uniqueStationsSubValue = `in ${summary.countryCount} ${summary.countryCount === 1 ? "country" : "countries"}`;

    //the collapse button is beside the pods, except on phones, where there
    //isn't the width for that and it goes under them
    return (
        <Group
            gap={compact ? 4 : "xs"}
            align={compact ? "flex-end" : "flex-start"}
            wrap="nowrap"
            style={{ flexDirection: compact ? "column" : "row" }}
        >
            <Group
                gap="md"
                style={
                    compact
                        ? { alignSelf: "stretch" }
                        : { flex: 1, minWidth: 0 }
                }
            >
                <WsjtxPod />
                <Paper withBorder radius="md">
                    <Group gap={compact ? 6 : 20} align="stretch">
                        <FurthestTxPod row={summary.furthestTx} />
                        <Divider orientation="vertical" />
                        <FurthestRxPod row={summary.furthestRx} />
                        <Divider orientation="vertical" />
                        {wsjtxAvailable && (
                            <>
                                <WorkingPod />
                                <Divider orientation="vertical" />
                            </>
                        )}
                        {wsjtxAvailable && settings.wsjtxLogQsos && (
                            <>
                                <SessionQsoPod />
                                <Divider orientation="vertical" />
                            </>
                        )}
                        <Tooltip
                            label="Stations that heard you or that you heard"
                            withArrow
                        >
                            <span>
                                <PodBase
                                    label="Stations"
                                    value={summary.stationCount}
                                    subvalue={uniqueStationsSubValue}
                                />
                            </span>
                        </Tooltip>

                        <Divider orientation="vertical" visibleFrom="sm" />
                        <Box visibleFrom="sm">
                            <ElapsedTimePod
                                mostRecentTxSpot={mostRecentTxSpot}
                            />
                        </Box>
                    </Group>
                </Paper>
                {/* grows with the tiles, but no wider than they need. If
                        there isn't room for all of them the tiles scroll. */}
                <Paper
                    withBorder
                    radius="md"
                    visibleFrom="sm"
                    style={{
                        flex: `1 1 ${bandsMinWidth}px`,
                        minWidth: bandsMinWidth,
                        maxWidth: "max-content",
                    }}
                >
                    <BandsPod
                        rows={bandRows}
                        tileWidth={BAND_TILE_WIDTH}
                        unitType={settings.unitType}
                    />
                </Paper>

                {/* web only, and not on phones. Not rendered at all there, since
                        a hidden chart has no size and warns about it */}
                {appState.showPods &&
                    !compact &&
                    PLATFORM !== Platform.DESKTOP && (
                        <ChartContainer
                            spots={filteredTxSpots}
                            unitType={settings.unitType}
                        />
                    )}
            </Group>

            <ActionIcon
                variant="default"
                size="sm"
                aria-label="Collapse summary"
                title="Collapse summary"
                onClick={() => setShowPods(false)}
            >
                <IconChevronUp size={16} />
            </ActionIcon>
        </Group>
    );
};
