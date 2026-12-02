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

import { createElement, useCallback } from "react";
import { Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { useSpotData } from "@/contexts/SpotDataContext";
import { useWsjtx } from "@/contexts/WsjtxContext";
import { useQsos } from "@/contexts/QsoContext";
import { useNotifications } from "@/contexts/NotificationContext";

const confirm = ({ title, message, confirmLabel = "Delete", onConfirm }) =>
    modals.openConfirmModal({
        title,
        centered: true,
        confirmProps: { color: "red" },
        children: createElement(Text, { size: "sm" }, message),
        labels: { confirm: confirmLabel, cancel: "Cancel" },
        onConfirm,
    });

//asks before resetting the session (which deletes the spots), or deleting
//all the QSOs. Used by the table and
//the desktop menu. Must be inside ModalsProvider and NotificationProvider
export function useDeleteData() {
    const { clearSpots, restartSession } = useSpotData();
    const { clearRxSpots } = useWsjtx();
    const { qsos, clearQsos, clearSessionQsos } = useQsos();
    const qsoCount = qsos.length;
    const { notify } = useNotifications();

    //a new session starts with no spots, so the timer, summaries and charts
    //all cover the same time. QSOs are kept
    const confirmResetSession = useCallback(
        () =>
            confirm({
                title: "Reset Session",
                message:
                    "Start a new session? This deletes all TX and RX spots and restarts the session timer. Your QSOs are kept. This can't be undone.",
                confirmLabel: "Reset",
                onConfirm: () => {
                    clearSpots();
                    clearRxSpots();
                    clearSessionQsos();
                    restartSession();
                },
            }),
        [clearSpots, clearRxSpots, clearSessionQsos, restartSession],
    );

    //with nothing to delete (the desktop menu item is always enabled), just
    //says so rather than asking
    const confirmDeleteQsos = useCallback(() => {
        if (!qsoCount) {
            notify({
                id: "delete-qsos",
                title: "No QSO history",
                message: "There are no QSOs to delete.",
            });
            return;
        }

        confirm({
            title: "Delete QSO History",
            message: `Are you sure you want to delete all ${qsoCount.toLocaleString()} QSOs, imported and logged? Your log files aren't changed, and can be imported again.`,
            onConfirm: clearQsos,
        });
    }, [qsoCount, clearQsos, notify]);

    return { confirmResetSession, confirmDeleteQsos, qsoCount };
}
