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

import { useEffect } from "react";
import { DesktopEvent } from "@/enums/DesktopEvent";
import { MenuAction } from "@/enums/MenuAction";
import { useDeleteData } from "@/hooks/useDeleteData";
import { listenToDesktopEvent } from "@/utils/platform";
import { MENU_ACTIONS } from "@/utils/menu";

//does what the desktop menu's action items ask, like resetting the session.
//Shows nothing itself. Must be inside ModalsProvider
export const MenuActions = () => {
    const { confirmResetSession, confirmDeleteQsos } = useDeleteData();

    useEffect(
        () =>
            listenToDesktopEvent(DesktopEvent.MENU_ACTION, (id) => {
                const action = MENU_ACTIONS[id];
                if (action === MenuAction.RESET_SESSION) confirmResetSession();
                else if (action === MenuAction.DELETE_QSOS) {
                    confirmDeleteQsos();
                }
            }),
        [confirmResetSession, confirmDeleteQsos],
    );

    return null;
};
