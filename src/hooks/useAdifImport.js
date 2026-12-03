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

import { useCallback } from "react";
import { useQsos } from "@/contexts/QsoContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { useSettings } from "@/contexts/SettingsContext";
import { NotificationType } from "@/enums/NotificationType";

const plural = (n, word) =>
    `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

//what an import did, for its notification
const describeImport = ({ added, duplicates, skipped, otherModes, total }) =>
    [
        `Added ${plural(added, "QSO")}.`,
        duplicates && `${plural(duplicates, "duplicate")} skipped.`,
        otherModes && `${plural(otherModes, "QSO")} in other modes skipped.`,
        skipped &&
            `${plural(skipped, "record")} without a call or date skipped.`,
        `${plural(total, "QSO")} in all.`,
    ]
        .filter(Boolean)
        .join(" ");

//imports ADIF files and says how it went. Must be inside NotificationProvider
export function useAdifImport() {
    const { importAdifText } = useQsos();
    const { notify } = useNotifications();
    const { settings } = useSettings();

    //name is the file's, for the notification. adif is its text or bytes
    const importText = useCallback(
        async (name, adif) => {
            try {
                notify({
                    id: "adif-import",
                    title: `Imported ${name}`,
                    message: describeImport(
                        await importAdifText(adif, {
                            knownModesOnly: settings.importKnownModesOnly,
                        }),
                    ),
                });
            } catch (error) {
                console.error("Could not import QSOs", error);
                notify({
                    id: "adif-import",
                    type: NotificationType.ERROR,
                    title: `Could not import ${name}`,
                    message: "The QSOs couldn't be saved. Nothing was added.",
                });
            }
        },
        [importAdifText, notify, settings.importKnownModesOnly],
    );

    //asks for a file, then imports it
    const chooseFile = useCallback(() => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".adi,.adif";
        input.onchange = async () => {
            const file = input.files?.[0];
            if (!file) return;

            try {
                //as bytes, as ADIF lengths count bytes (see parseAdif)
                await importText(
                    file.name,
                    new Uint8Array(await file.arrayBuffer()),
                );
            } catch (error) {
                console.error("Could not read", file.name, error);
                notify({
                    id: "adif-import",
                    type: NotificationType.ERROR,
                    title: `Could not read ${file.name}`,
                });
            }
        };
        input.click();
    }, [importText, notify]);

    return { chooseFile, importText };
}
