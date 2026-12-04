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

import { Suspense } from "react";

import "./styles/global.css";
import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";

import { MantineProvider } from "@mantine/core";
import { theme } from "./theme";

import { Outlet, useLocation } from "react-router";
import { SettingsProvider, useSettings } from "./contexts/SettingsContext";
import { AppStateProvider } from "./contexts/AppStateContext";
import { SpotDataProvider } from "./contexts/SpotDataContext";
import { QsoProvider } from "./contexts/QsoContext";

//const App = (props) => {

import "@fontsource/roboto-mono/400.css";
import "@fontsource/roboto-mono/500.css";
import "@fontsource/roboto-mono/600.css";
import { DisplayMode } from "./enums/DisplayMode";
import { ModalsProvider } from "@mantine/modals";
import { WsjtxProvider } from "./contexts/WsjtxContext";
import { RxSpotStatusProvider } from "./contexts/RxSpotStatusContext";
import { useDesktopMenu } from "./hooks/useDesktopMenu";
import { NotificationProvider } from "./contexts/NotificationContext";
import { MapCaptureProvider } from "./contexts/MapCaptureContext";
import { GridMismatchNotice } from "./screens/notifications/GridMismatchNotice";
import { SecondWsjtxNotice } from "./screens/notifications/SecondWsjtxNotice";
import { AdifMenuImport } from "./screens/notifications/AdifMenuImport";
import { WsjtxLogImport } from "./screens/notifications/WsjtxLogImport";
import { MenuActions } from "./screens/notifications/MenuActions";
import { ErrorBoundary } from "./screens/ErrorBoundary";

export default function App() {
    return (
        <SettingsProvider>
            <AppStateProvider>
                <SpotDataProvider>
                    <QsoProvider>
                        <WsjtxProvider>
                            <RxSpotStatusProvider>
                                {/* outside ThemedApp, so the desktop menu
                                    knows when there is a map */}
                                <MapCaptureProvider>
                                    <ThemedApp />
                                </MapCaptureProvider>
                            </RxSpotStatusProvider>
                        </WsjtxProvider>
                    </QsoProvider>
                </SpotDataProvider>
            </AppStateProvider>
        </SettingsProvider>
    );
}

function ThemedApp() {
    const { settings } = useSettings();
    const { pathname } = useLocation();
    useDesktopMenu();

    const colorScheme =
        settings.displayMode === DisplayMode.DARK ? "dark" : "light";

    return (
        <MantineProvider theme={theme} forceColorScheme={colorScheme}>
            <ModalsProvider>
                <NotificationProvider>
                    <div id="main">
                        <ErrorBoundary resetKey={pathname}>
                            <Suspense fallback={null}>
                                <Outlet />
                            </Suspense>
                        </ErrorBoundary>
                    </div>
                    <GridMismatchNotice />
                    <SecondWsjtxNotice />
                    <AdifMenuImport />
                    <WsjtxLogImport />
                    <MenuActions />
                </NotificationProvider>
            </ModalsProvider>
        </MantineProvider>
    );
}
