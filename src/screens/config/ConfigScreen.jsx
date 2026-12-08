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

import {
    TextInput,
    Button,
    Fieldset,
    Stack,
    Group,
    Box,
    Text,
    Switch,
    Checkbox,
    Divider,
    SegmentedControl,
    Anchor,
    Tabs,
} from "@mantine/core";

import { useForm } from "@mantine/form";
import { useSettings } from "@/contexts/SettingsContext";

import { isValidCallsign, isValidMaidenheadGrid } from "@/utils/radio";

import { useSearchParams } from "react-router";
import NavBar from "@/screens/nav/NavBar";
import { WsjtxSettings } from "./WsjtxSettings";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import { unlockAlertSound } from "@/utils/alertSound";
import classes from "./ConfigScreen.module.css";
import screenClasses from "@/screens/screens.module.css";
import { UnitType } from "@/enums/UnitType";
import { TimeMode } from "@/enums/TimeMode";
import { DisplayMode } from "@/enums/DisplayMode";
import { GRID_TYPE_INFO, GridType } from "@/enums/GridType";
import { Mode } from "@/enums/Mode";
import { ElevationValue } from "@/lib/twilight";


//the sections in the side list. The open one is in the url (?section=), so a
//plain link to settings, like the one in a notification, opens the first
const Section = {
    STATION: "station",
    WSJTX: "wsjtx",
    DISPLAY: "display",
    MAP: "map",
    LOG: "log",
    MISC: "misc",
};

//what "Known modes only" keeps, for the note under it
const KNOWN_MODES = Mode.cases.filter((mode) => mode !== Mode.UNKNOWN);

const SECTIONS = [
    { value: Section.STATION, label: "Station" },
    { value: Section.DISPLAY, label: "General" },
    { value: Section.MAP, label: "Map" },
    { value: Section.LOG, label: "Log" },
    //the web version has no WSJT-X
    ...(PLATFORM === Platform.DESKTOP
        ? [{ value: Section.WSJTX, label: "WSJT-X" }]
        : []),

    { value: Section.MISC, label: "Misc" },
];

const greylineLayers = [
    {
        value: ElevationValue.HORIZON,
        label: "Horizon",
        color: "orange.7",
    },
    {
        value: ElevationValue.CIVIL,
        label: "Civil twilight",
        color: "blue.7",
    },
    {
        value: ElevationValue.NAUTICAL,
        label: "Nautical twilight",
        color: "violet.9",
    },
    {
        value: ElevationValue.ASTRONOMICAL,
        label: "Astronomical twilight",
        color: "gray.7",
    },
];

const SwatchLabel = ({ text, color }) => (
    <Group gap="xs" wrap="nowrap" justify="space-between">
        <span>{text}</span>
        <Box w={24} h={4} bg={color} style={{ borderRadius: 2 }} />
    </Group>
);

export default function ConfigScreen() {

    const [searchParams, setSearchParams] = useSearchParams();
    const requested = searchParams.get("section");
    const section = SECTIONS.some((s) => s.value === requested)
        ? requested
        : Section.STATION;

    const {
        settings,
        setCallsign,
        setGrid,
        setUnitType,
        setTimeMode,
        setDisplayMode,
        setShowGreyline,
        setShowGridOverlay,
        setGridType,
        setFillWorkedGrid,
        setShowDistanceOverlay,
        setShowDistanceRings,
        setShowMaxDistance,
        setElevationValues,
        setDemoMode,
        setImportKnownModesOnly,
        setOfflineMap,
        setCqAlert,
    } = useSettings();

    const form = useForm({
        initialValues: {
            callsign: settings.callsign,
            grid: settings.grid,
        },
        validate: {
            callsign: (callsign) => {
                return isValidCallsign(callsign.trim())
                    ? null
                    : "Invalid callsign";
            },
            grid: (grid) => {
                const g = grid.trim();

                if (!g.length) {
                    return null;
                }

                let o = isValidMaidenheadGrid(g);

                return o ? null : "Invalid Maidenhead grid";
            },
        },
    });

    const onUpdateClick = (props) => {
        const c = props.callsign.trim();
        const g = props.grid.trim();

        setCallsign(c);
        setGrid(g);
    };

    const hasCallsign =
        settings.callsign != null && settings.callsign.length > 0;

    return (
        <div
            className={`${screenClasses.centerScreen} ${screenClasses.screen}`}
        >
            <div
                className={`${classes.settings} ${screenClasses.footerPadding}`}
            >
                <Stack gap="lg">
                    <NavBar />

                    {!hasCallsign && (
                        <Group pt="md" justify="center">
                            <Text size="sm" c="dimmed">
                                Enter Station info to view dashboard
                            </Text>
                        </Group>
                    )}
                    {/* panels stay mounted, so switching sections doesn't lose
                        what has been typed */}
                    <Tabs
                        orientation="vertical"
                        variant="pills"
                        value={section}
                        onChange={(value) =>
                            setSearchParams(
                                { section: value },
                                { replace: true },
                            )
                        }
                        classNames={{
                            root: classes.sections,
                            list: classes.list,
                            tab: classes.tab,
                            tabLabel: classes.tabLabel,
                            panel: classes.panel,
                        }}
                    >
                        <Tabs.List aria-label="Settings sections">
                            {SECTIONS.map((s) => (
                                <Tabs.Tab key={s.value} value={s.value}>
                                    {s.label}
                                </Tabs.Tab>
                            ))}
                        </Tabs.List>

                        <Tabs.Panel value={Section.STATION}>
                            <form onSubmit={form.onSubmit(onUpdateClick)}>
                                <Fieldset legend="Station">
                                    <Stack gap="md">
                                        <TextInput
                                            required
                                            label="Callsign"
                                            placeholder="callsign"
                                            key={form.key("callsign")}
                                            {...form.getInputProps("callsign")}
                                        />
                                        <TextInput
                                            label="Current grid"
                                            description="Where you are operating from now. Used for the map and distances. 4 or 6 characters."
                                            placeholder="grid"
                                            key={form.key("grid")}
                                            {...form.getInputProps("grid")}
                                        />
                                        <Button type="submit" variant="filled">
                                            Update station
                                        </Button>
                                    </Stack>
                                </Fieldset>
                            </form>
                        </Tabs.Panel>

                        {PLATFORM === Platform.DESKTOP && (
                            <Tabs.Panel value={Section.WSJTX}>
                                <WsjtxSettings />
                            </Tabs.Panel>
                        )}

                        <Tabs.Panel value={Section.DISPLAY}>
                            <Fieldset legend="General">
                                <Stack gap="md">
                                    <Stack gap={4}>
                                        <Text size="sm" fw={600}>
                                            Theme
                                        </Text>
                                        <SegmentedControl
                                            fullWidth
                                            value={settings.displayMode}
                                            onChange={setDisplayMode}
                                            data={[
                                                {
                                                    label: "Light",
                                                    value: DisplayMode.LIGHT,
                                                },
                                                {
                                                    label: "Dark",
                                                    value: DisplayMode.DARK,
                                                },
                                            ]}
                                        />
                                    </Stack>

                                    <Stack gap={4}>
                                        <Text size="sm" fw={600}>
                                            Units
                                        </Text>
                                        <SegmentedControl
                                            fullWidth
                                            value={settings.unitType}
                                            onChange={setUnitType}
                                            data={[
                                                {
                                                    label: "Metric",
                                                    value: UnitType.METRIC,
                                                },
                                                {
                                                    label: "Imperial",
                                                    value: UnitType.IMPERIAL,
                                                },
                                            ]}
                                        />
                                    </Stack>

                                    <Stack gap={4}>
                                        <Text size="sm" fw={600}>
                                            Time zone
                                        </Text>
                                        <SegmentedControl
                                            fullWidth
                                            value={settings.timeMode}
                                            onChange={setTimeMode}
                                            data={[
                                                {
                                                    label: "UTC",
                                                    value: TimeMode.UTC,
                                                },
                                                {
                                                    label: "Local",
                                                    value: TimeMode.LOCAL,
                                                },
                                            ]}
                                        />
                                    </Stack>
                                </Stack>
                            </Fieldset>
                        </Tabs.Panel>

                        <Tabs.Panel value={Section.MAP}>
                            {PLATFORM === Platform.DESKTOP && (
                                <Fieldset legend="Map" mb="md">
                                    <Switch
                                        label="Use offline map"
                                        description="Use the map bundled with the app, which works without an internet connection"
                                        labelPosition="left"
                                        checked={settings.offlineMap}
                                        onChange={(e) =>
                                            setOfflineMap(
                                                e.currentTarget.checked,
                                            )
                                        }
                                        styles={{
                                            body: {
                                                justifyContent: "space-between",
                                            },
                                        }}
                                    />
                                </Fieldset>
                            )}

                            {PLATFORM === Platform.DESKTOP && (
                                <Fieldset legend="Alerts" mb="md">
                                    <Switch
                                        label="New CQ alert"
                                        description="Play a sound when a CQ from a grid square not in your log is heard on the visible part of the map. Needs WSJT-X and an imported log."
                                        labelPosition="left"
                                        checked={settings.cqAlert}
                                        onChange={(e) => {
                                            const on = e.currentTarget.checked;
                                            //this click is what lets the
                                            //sound play later
                                            if (on) unlockAlertSound();
                                            setCqAlert(on);
                                        }}
                                        styles={{
                                            body: {
                                                justifyContent: "space-between",
                                            },
                                        }}
                                    />
                                </Fieldset>
                            )}

                            <Fieldset legend="Map overlays">
                                <Stack gap="md">
                                    <Switch
                                        label="Grey line"
                                        description="Display grey line and twilight bands"
                                        labelPosition="left"
                                        checked={settings.showGreyline}
                                        onChange={(e) =>
                                            setShowGreyline(
                                                e.currentTarget.checked,
                                            )
                                        }
                                        styles={{
                                            body: {
                                                justifyContent: "space-between",
                                            },
                                        }}
                                    />

                                    <Divider />

                                    <Checkbox.Group
                                        value={settings.elevationValues}
                                        onChange={setElevationValues}
                                    >
                                        <Stack gap="md">
                                            {greylineLayers.map((layer) => (
                                                <Checkbox
                                                    key={layer.value}
                                                    value={layer.value}
                                                    disabled={
                                                        !settings.showGreyline
                                                    }
                                                    label={
                                                        <Group
                                                            gap="xs"
                                                            wrap="nowrap"
                                                            justify="space-between"
                                                        >
                                                            <span>
                                                                {layer.label}
                                                            </span>
                                                            <Box
                                                                w={24}
                                                                h={4}
                                                                bg={layer.color}
                                                                style={{
                                                                    borderRadius: 2,
                                                                }}
                                                            />
                                                        </Group>
                                                    }
                                                    styles={{
                                                        label: {
                                                            width: "100%",
                                                        },
                                                        labelWrapper: {
                                                            flex: 1,
                                                        },
                                                    }}
                                                />
                                            ))}
                                        </Stack>
                                    </Checkbox.Group>

                                    <Divider />

                                    <Switch
                                        label="Grid"
                                        description="Display a grid overlay on the map."
                                        labelPosition="left"
                                        checked={settings.showGridOverlay}
                                        onChange={(e) =>
                                            setShowGridOverlay(
                                                e.currentTarget.checked,
                                            )
                                        }
                                        styles={{
                                            body: {
                                                justifyContent: "space-between",
                                            },
                                        }}
                                    />

                                    {/* one at a time. The switch and the map
                                        button turn on whichever is picked */}
                                    <SegmentedControl
                                        fullWidth
                                        value={settings.gridType}
                                        onChange={setGridType}
                                        data={GridType.cases.map((type) => ({
                                            label: GRID_TYPE_INFO[type].label,
                                            value: type,
                                        }))}
                                    />

                                    <Checkbox
                                        label="Shade grid regions that contain QSOs"
                                        checked={settings.fillWorkedGrid}
                                        onChange={(e) =>
                                            setFillWorkedGrid(
                                                e.currentTarget.checked,
                                            )
                                        }
                                    />

                                    <Divider />

                                    <Switch
                                        label="Distance rings"
                                        description="Draw distance rings around your station"
                                        labelPosition="left"
                                        checked={settings.showDistanceOverlay}
                                        onChange={(e) =>
                                            setShowDistanceOverlay(
                                                e.currentTarget.checked,
                                            )
                                        }
                                        styles={{
                                            body: {
                                                justifyContent: "space-between",
                                            },
                                        }}
                                    />

                                    <Stack gap="md">
                                        <Checkbox
                                            disabled={
                                                !settings.showDistanceOverlay
                                            }
                                            checked={settings.showDistanceRings}
                                            onChange={(e) =>
                                                setShowDistanceRings(
                                                    e.currentTarget.checked,
                                                )
                                            }
                                            label={
                                                <SwatchLabel
                                                    text="Distance"
                                                    color="gray.6"
                                                />
                                            }
                                            styles={{
                                                label: { width: "100%" },
                                                labelWrapper: { flex: 1 },
                                            }}
                                        />
                                        <Checkbox
                                            disabled={
                                                !settings.showDistanceOverlay
                                            }
                                            checked={settings.showMaxDistance}
                                            onChange={(e) =>
                                                setShowMaxDistance(
                                                    e.currentTarget.checked,
                                                )
                                            }
                                            label={
                                                <SwatchLabel
                                                    text="Max distance"
                                                    color="teal.6"
                                                />
                                            }
                                            styles={{
                                                label: { width: "100%" },
                                                labelWrapper: { flex: 1 },
                                            }}
                                        />
                                        <Text size="xs" c="dimmed">
                                            Note: Larger distance rings may look
                                            distorted due to how the map
                                            projection stretches the world.
                                        </Text>
                                    </Stack>
                                </Stack>
                            </Fieldset>
                        </Tabs.Panel>

                        <Tabs.Panel value={Section.LOG}>
                            <Fieldset legend="ADIF import">
                                <Stack gap="md">
                                    <Switch
                                        label="Known modes only"
                                        description="Only import QSOs in modes the app knows. Applies to the next import."
                                        labelPosition="left"
                                        checked={settings.importKnownModesOnly}
                                        onChange={(e) =>
                                            setImportKnownModesOnly(
                                                e.currentTarget.checked,
                                            )
                                        }
                                        styles={{
                                            body: {
                                                justifyContent: "space-between",
                                            },
                                        }}
                                    />
                                    <Text size="xs" c="dimmed">
                                        Known modes: {KNOWN_MODES.join(", ")}
                                    </Text>
                                </Stack>
                            </Fieldset>
                        </Tabs.Panel>

                        <Tabs.Panel value={Section.MISC}>
                            <Fieldset legend="Demo">
                                <Stack gap="md">
                                    <Checkbox
                                        checked={settings.demoMode}
                                        onChange={(e) =>
                                            setDemoMode(e.currentTarget.checked)
                                        }
                                        label="Add mock spots"
                                        styles={{
                                            label: { width: "100%" },
                                            labelWrapper: { flex: 1 },
                                        }}
                                    />
                                    <Text size="xs" c="dimmed">
                                        Adds generated spot data. Change
                                        requires{" "}
                                        <Anchor
                                            component="button"
                                            type="button"
                                            inherit
                                            onClick={() =>
                                                window.location.reload()
                                            }
                                        >
                                            page refresh
                                        </Anchor>{" "}
                                        to take effect.
                                    </Text>
                                </Stack>
                            </Fieldset>
                        </Tabs.Panel>
                    </Tabs>
                </Stack>
            </div>
        </div>
    );
}
