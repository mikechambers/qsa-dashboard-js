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
import { useAdifImport } from "@/hooks/useAdifImport";
import { useNotifications } from "@/contexts/NotificationContext";
import { NotificationType } from "@/enums/NotificationType";
import { listenToDesktopEvent } from "@/utils/platform";
import { latin1ToBytes } from "@/utils/adif";

//imports the file chosen with the desktop menu's Import ADIF item. The Rust
//side opens and reads it. Shows nothing itself
export const AdifMenuImport = () => {
    const { importText } = useAdifImport();
    const { notify } = useNotifications();

    useEffect(
        () =>
            listenToDesktopEvent(
                DesktopEvent.ADIF_FILE,
                ({ name, text, latin1, error }) => {
                    if (error) {
                        notify({
                            id: "adif-import",
                            type: NotificationType.ERROR,
                            title: `Could not read ${name}`,
                            message: error,
                        });
                        return;
                    }
                    //a file that isn't UTF-8 comes as one character per
                    //byte, so turn it back into those bytes
                    importText(name, latin1 ? latin1ToBytes(text) : text);
                },
            ),
        [importText, notify],
    );

    return null;
};
