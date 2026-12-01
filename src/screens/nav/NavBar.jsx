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

import { NavLink, useMatch } from "react-router";
import { Group, Tooltip } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";

import { useSettings } from "@/contexts/SettingsContext";
import { ABOUT_PATH, DASHBOARD_PATH, SETTINGS_PATH } from "@/consts/config";

import classes from "./NavBar.module.css";

//NavLink adds the "active" class and aria-current to the current page
const linkClass = ({ isActive }) =>
    isActive ? `${classes.link} ${classes.active}` : classes.link;

export default function NavBar() {
    const { settings } = useSettings();

    //only lock Dashboard on the settings page. Elsewhere the link works, and
    //the dashboard redirects to settings if there is no callsign
    const onSettings = useMatch(SETTINGS_PATH);
    const dashboardLocked = onSettings && !settings.callsign;

    return (
        <Group component="nav" gap="lg" w="100%" className={classes.nav}>
            {dashboardLocked ? (
                <Tooltip label="Enter station info first">
                    <span
                        role="link"
                        aria-disabled="true"
                        tabIndex={0}
                        className={`${classes.link} ${classes.disabled}`}
                    >
                        <IconLock size={14} aria-hidden="true" />
                        Dashboard
                    </span>
                </Tooltip>
            ) : (
                <NavLink to={DASHBOARD_PATH} className={linkClass}>
                    Dashboard
                </NavLink>
            )}
            <NavLink to={SETTINGS_PATH} className={linkClass}>
                Settings
            </NavLink>
            <NavLink to={ABOUT_PATH} className={linkClass}>
                About
            </NavLink>
        </Group>
    );
}
