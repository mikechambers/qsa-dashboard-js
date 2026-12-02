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

const confirm = ({ title, message, onConfirm }) =>
    modals.openConfirmModal({
        title,
        centered: true,
        confirmProps: { color: "red" },
        children: createElement(Text, { size: "sm" }, message),
        labels: { confirm: "Delete", cancel: "Cancel" },
        onConfirm,
    });

//asks before deleting all the spots, or all the QSOs. Used by the table and
//the desktop menu. Must be inside ModalsProvider
export function useDeleteData() {
    const { clearSpots } = useSpotData();
    const { clearRxSpots } = useWsjtx();
    const { qsos, clearQsos } = useQsos();
    const qsoCount = qsos.length;

    const confirmDeleteSpots = useCallback(
        () =>
            confirm({
                title: "Delete All Spots",
                message:
                    "Are you sure you want to delete all spots? This action cannot be undone.",
                onConfirm: () => {
                    clearSpots();
                    clearRxSpots();
                },
            }),
        [clearSpots, clearRxSpots],
    );

    const confirmDeleteQsos = useCallback(
        () =>
            confirm({
                title: "Delete QSO History",
                message: qsoCount
                    ? `Are you sure you want to delete all ${qsoCount.toLocaleString()} QSOs, imported and logged? Your log files aren't changed, and can be imported again.`
                    : "There are no QSOs to delete.",
                onConfirm: clearQsos,
            }),
        [qsoCount, clearQsos],
    );

    return { confirmDeleteSpots, confirmDeleteQsos, qsoCount };
}
