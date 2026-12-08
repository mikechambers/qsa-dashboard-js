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

import { Fragment } from "react";
import {
    Title,
    Text,
    Stack,
    Anchor,
    Group,
    List,
    Divider,
} from "@mantine/core";

import "@mantine/lightbox/styles.css";
import { useState } from "react";
import { Image, SimpleGrid } from "@mantine/core";
import { Lightbox } from "@mantine/lightbox";

import screenClasses from "@/screens/screens.module.css";
import NavBar from "@/screens/nav/NavBar";
import { APP_VERSION, BUILD_DATE, GIT_VERSION } from "@/consts";
import SCREENSHOT_OVERVIEW from "@/assets/screenshot-overview.webp";
import SCREENSHOT_OVERVIEW_THUMB from "@/assets/screenshot-overview-thumb.webp";
import SCREENSHOT_COLLAPSED from "@/assets/screenshot-collapsed.webp";
import SCREENSHOT_COLLAPSED_THUMB from "@/assets/screenshot-collapsed-thumb.webp";
import SCREENSHOT_WSJTX from "@/assets/screenshot-wsjt-x.webp";
import SCREENSHOT_WSJTX_THUMB from "@/assets/screenshot-wsjt-x-thumb.webp";
import SCREENSHOT_GRID from "@/assets/screenshot-grid.webp";
import SCREENSHOT_GRID_THUMB from "@/assets/screenshot-grid-thumb.webp";
import SCREENSHOT_FILTERS from "@/assets/screenshot-filters.webp";
import SCREENSHOT_FILTERS_THUMB from "@/assets/screenshot-filters-thumb.webp";
import SCREENSHOT_DARK from "@/assets/screenshot-darkmode.webp";
import SCREENSHOT_DARK_THUMB from "@/assets/screenshot-darkmode-thumb.webp";
import SCREENSHOT_SHARE from "@/assets/screenshot-share.webp";
import SCREENSHOT_SHARE_THUMB from "@/assets/screenshot-share-thumb.webp";
import SCREENSHOT_SETTINGS from "@/assets/screenshot-settings.webp";
import SCREENSHOT_SETTINGS_THUMB from "@/assets/screenshot-settings-thumb.webp";
import SCREENSHOT_MOBILE from "@/assets/screenshot-mobile.webp";
import SCREENSHOT_MOBILE_THUMB from "@/assets/screenshot-mobile-thumb.webp";
import { ThirdPartyLicenses } from "./ThirdPartyLicenses";

const REPO_URL = "https://github.com/mikechambers/qsa-dashboard-js";
const REPORT_ISSUES_URL =
    "https://github.com/mikechambers/qsa-dashboard-js/issues";

const FOLLOW_LINKS = [
    { label: "Website", href: "https://www.mikechambers.com/blog/about/" },
    { label: "GitHub", href: "https://github.com/mikechambers/" },
    { label: "X / Twitter", href: "https://x.com/mesh/" },
    { label: "Threads", href: "https://www.threads.com/@mesh2325" },
];

const ExternalLink = ({ href, children, ...props }) => (
    <Anchor href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
    </Anchor>
);

const Section = ({ title, children }) => (
    <Stack gap="sm">
        <Text tt="uppercase" fz="xs" fw={700} lts="0.1em" c="dimmed">
            {title}
        </Text>
        <Divider />
        {children}
    </Stack>
);

export const AboutScreen = () => {
    const [opened, setOpened] = useState(false);
    const [index, setIndex] = useState(0);
    const slides = [
        {
            src: SCREENSHOT_OVERVIEW,
            thumb: SCREENSHOT_OVERVIEW_THUMB,
            alt: "Overview",
            caption: "Overview",
        },
        {
            src: SCREENSHOT_COLLAPSED,
            thumb: SCREENSHOT_COLLAPSED_THUMB,
            alt: "Collapsed layout",
            caption: "Collapsed layout",
        },
        {
            src: SCREENSHOT_WSJTX,
            thumb: SCREENSHOT_WSJTX_THUMB,
            alt: "WSJT-X integration (desktop)",
            caption: "WSJT-X integration (desktop)",
        },
        {
            src: SCREENSHOT_GRID,
            thumb: SCREENSHOT_GRID_THUMB,
            alt: "Grid overlay with worked grids",
            caption: "Grid overlay with worked grids",
        },
        {
            src: SCREENSHOT_FILTERS,
            thumb: SCREENSHOT_FILTERS_THUMB,
            alt: "Filters enabled",
            caption: "Filters enabled",
        },
        {
            src: SCREENSHOT_DARK,
            thumb: SCREENSHOT_DARK_THUMB,
            alt: "Dark mode",
            caption: "Dark mode",
        },
        {
            src: SCREENSHOT_SHARE,
            thumb: SCREENSHOT_SHARE_THUMB,
            alt: "Shared map image",
            caption: "Shared map image",
        },
        {
            src: SCREENSHOT_SETTINGS,
            thumb: SCREENSHOT_SETTINGS_THUMB,
            alt: "Settings",
            caption: "Settings",
        },
        {
            src: SCREENSHOT_MOBILE,
            thumb: SCREENSHOT_MOBILE_THUMB,
            alt: "Mobile",
            caption: "Mobile",
        },
    ];
    return (
        <div
            className={`${screenClasses.centerScreen} ${screenClasses.screen}`}
        >
            <Stack
                w="100%"
                maw={640}
                gap="xl"
                className={screenClasses.footerPadding}
            >
                <NavBar />

                <Stack gap="xs">
                    <Title order={1} fz={48} fw={800} lh={1.05} lts="-0.02em">
                        QSA Dashboard
                    </Title>

                    <Text fz="xl" c="dimmed" lh={1.4}>
                        Realtime digital signal propagation reporting.
                    </Text>
                </Stack>

                <Stack gap="sm">
                    <Text>
                        QSA Dashboard is a cross-platform desktop and web based
                        dashboard created by{" "}
                        <ExternalLink href="https://www.mikechambers.com">
                            Mike Chambers
                        </ExternalLink>{" "}
                        (W6MSH) for tracking realtime amateur radio signal
                        propagation for digital modes. It provides insight into
                        how your signal is propagating, as well as antenna
                        performance and band conditions for the station you are
                        tracking.
                    </Text>
                    <Text>
                        Spots (TX) are stations that heard you. Spots (RX) are
                        stations you heard.
                    </Text>
                    <Text>
                        Source code is available on{" "}
                        <ExternalLink href={REPO_URL}>GitHub</ExternalLink> and
                        is released under an MIT open source license.
                    </Text>

                    <Group>
                        <Lightbox
                            opened={opened}
                            onClose={() => setOpened(false)}
                            slides={slides}
                            currentIndex={index}
                            onIndexChange={setIndex}
                        />

                        <SimpleGrid cols={3}>
                            {slides.map((slide, i) => (
                                <Image
                                    key={slide.src}
                                    src={slide.thumb}
                                    alt={slide.alt}
                                    radius="md"
                                    style={{ cursor: "pointer" }}
                                    onClick={() => {
                                        setIndex(i);
                                        setOpened(true);
                                    }}
                                />
                            ))}
                        </SimpleGrid>
                    </Group>
                </Stack>

                <Section title="Acknowledgements">
                    <Text>
                        Spot data comes from the{" "}
                        <ExternalLink href="https://www.mqtt.pskreporter.info/">
                            PSK Reporter MQTT feed
                        </ExternalLink>
                        , run by Tom Fanning (M0LTE). The spots themselves come
                        from Philip Gladstone's{" "}
                        <ExternalLink href="https://pskreporter.info">
                            pskreporter.info
                        </ExternalLink>
                        .
                    </Text>

                    <List>
                        <List.Item>
                            <ExternalLink href="https://maplibre.org">
                                MapLibre GL JS
                            </ExternalLink>{" "}
                            for the map, and{" "}
                            <ExternalLink href="https://turfjs.org">
                                Turf.js
                            </ExternalLink>{" "}
                            for great-circle paths and distance rings.
                        </List.Item>
                        <List.Item>
                            Web map styles by{" "}
                            <ExternalLink href="https://maptoolkit.net">
                                Maptoolkit
                            </ExternalLink>
                            , with map data from{" "}
                            <ExternalLink href="https://www.openstreetmap.org/copyright">
                                OpenStreetMap
                            </ExternalLink>{" "}
                            contributors.
                        </List.Item>

                        <List.Item>
                            <ExternalLink href="https://github.com/ham2k">
                                Ham2K
                            </ExternalLink>{" "}
                            libraries for grid square, distance and DXCC data.
                        </List.Item>
                        <List.Item>
                            Callsign country data from{" "}
                            <ExternalLink href="https://www.country-files.com">
                                Amateur Radio Country Files
                            </ExternalLink>{" "}
                            by Jim Reisert (AD1C), via the Ham2K library.
                        </List.Item>
                        <List.Item>
                            CQ and ITU zone borders from{" "}
                            <ExternalLink href="https://github.com/HB9HIL/hamradio-zones-geojson">
                                hamradio-zones-geojson
                            </ExternalLink>{" "}
                            by HB9HIL.
                        </List.Item>
                        <List.Item>
                            Spots (RX) come from PSK Reporter. In the desktop
                            app, they and CQ calls can come from{" "}
                            <ExternalLink href="https://wsjt.sourceforge.io">
                                WSJT-X
                            </ExternalLink>
                            , by Joe Taylor (K1JT) and the WSJT development
                            team.
                        </List.Item>
                        <List.Item>
                            Desktop app built with{" "}
                            <ExternalLink href="https://tauri.app">
                                Tauri
                            </ExternalLink>
                            . Its offline map is from{" "}
                            <ExternalLink href="https://protomaps.com">
                                Protomaps
                            </ExternalLink>
                            , read with{" "}
                            <ExternalLink href="https://github.com/protomaps/PMTiles">
                                PMTiles
                            </ExternalLink>
                            , with data from{" "}
                            <ExternalLink href="https://www.openstreetmap.org/copyright">
                                OpenStreetMap
                            </ExternalLink>{" "}
                            contributors and{" "}
                            <ExternalLink href="https://www.naturalearthdata.com">
                                Natural Earth
                            </ExternalLink>
                            , icons from{" "}
                            <ExternalLink href="https://github.com/tangrams/icons">
                                Tangram
                            </ExternalLink>{" "}
                            and labels in Noto Sans.
                        </List.Item>
                        <List.Item>
                            <ExternalLink href="https://tabler.io/icons">
                                Tabler Icons
                            </ExternalLink>{" "}
                            and the{" "}
                            <ExternalLink href="https://github.com/googlefonts/RobotoMono">
                                Roboto Mono
                            </ExternalLink>{" "}
                            font.
                        </List.Item>
                        <List.Item>
                            App built with{" "}
                            <ExternalLink href="https://mantine.dev">
                                Mantine
                            </ExternalLink>
                            ,{" "}
                            <ExternalLink href="https://github.com/mqttjs/MQTT.js">
                                MQTT.js
                            </ExternalLink>
                            ,{" "}
                            <ExternalLink href="https://react.dev">
                                React
                            </ExternalLink>
                            ,{" "}
                            <ExternalLink href="https://reactrouter.com">
                                React Router
                            </ExternalLink>
                            ,{" "}
                            <ExternalLink href="https://recharts.org">
                                Recharts
                            </ExternalLink>
                            ,{" "}
                            <ExternalLink href="https://tanstack.com/virtual">
                                TanStack Virtual
                            </ExternalLink>
                            ,{" "}
                            <ExternalLink href="https://www.embla-carousel.com">
                                Embla Carousel
                            </ExternalLink>{" "}
                            and{" "}
                            <ExternalLink href="https://vite.dev">
                                Vite
                            </ExternalLink>
                            .
                        </List.Item>
                    </List>

                    <Text>
                        <ThirdPartyLicenses />
                    </Text>
                </Section>

                <Section title="Bugs and feature requests">
                    <Text>
                        Found a bug or have an idea? Share it on{" "}
                        <ExternalLink href={REPORT_ISSUES_URL}>
                            the GitHub project page
                        </ExternalLink>
                        .
                    </Text>
                </Section>

                <Section title="Follow">
                    <Group gap="xs">
                        {FOLLOW_LINKS.map(({ label, href }, index) => (
                            <Fragment key={href}>
                                <ExternalLink href={href} fw={500}>
                                    {label}
                                </ExternalLink>

                                {index !== FOLLOW_LINKS.length - 1 && (
                                    <Text c="dimmed">|</Text>
                                )}
                            </Fragment>
                        ))}
                    </Group>
                </Section>

                <Text size="xs" c="dimmed" ta="center" ff="monospace">
                    v{APP_VERSION} ({GIT_VERSION}) · {BUILD_DATE}
                </Text>
            </Stack>
        </div>
    );
};
