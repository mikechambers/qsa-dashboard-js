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

import { useEffect, useRef } from "react";
import { useSettings } from "@/contexts/SettingsContext";
import { useQsos } from "@/contexts/QsoContext";
import { useNotifications } from "@/contexts/NotificationContext";
import { NotificationType } from "@/enums/NotificationType";
import { WsjtxMessageType } from "@/enums/WsjtxMessageType";
import { Platform } from "@/enums/Platform";
import { PLATFORM } from "@/utils/platform";
import { listenToWsjtx } from "@/utils/wsjtx";
import { getGridSquare } from "@/utils/radio";
import { qsoKey } from "@/utils/selection";
import { QSO_NOTIFICATION_LIMIT } from "@/consts/config";
import { useMapShare } from "@/hooks/useMapShare";
import { getAnchor } from "@/utils/shareImage";

//"K1ABC · FN42 · 20m FT8", from what is known
const describeQso = (qso) =>
    [
        qso.senderCall,
        getGridSquare(qso.senderLocation?.grid),
        qso.band && `${qso.band.toLowerCase()} ${qso.mode}`,
    ]
        .filter(Boolean)
        .join(" · ");

//adds each contact logged in WSJT-X to the QSOs, marked as from this session,
//and says so. A contact that was added gets a notification that stays open,
//with buttons to share a picture of it on the map. Only the newest
//QSO_NOTIFICATION_LIMIT stay. Desktop only, while WSJT-X and Log contacts are
//turned on. Shows nothing itself
export const WsjtxLogImport = () => {
    const { settings } = useSettings();
    const { importAdifText } = useQsos();
    const { notify, dismiss } = useNotifications();
    const { canShare, shareMap, copyMap, saveMap } = useMapShare();
    const on =
        PLATFORM === Platform.DESKTOP &&
        settings.wsjtxEnabled &&
        settings.wsjtxLogQsos;
    const knownModesOnly = settings.importKnownModesOnly;

    //the ids of the open notifications for added contacts, oldest first
    const openIds = useRef([]);

    //the share buttons, kept in a ref so a change doesn't restart listening
    const shareRef = useRef();
    useEffect(() => {
        shareRef.current = { canShare, shareMap, copyMap, saveMap };
    });

    useEffect(() => {
        if (!on) return;

        return listenToWsjtx(async (message) => {
            if (message.type !== WsjtxMessageType.LOGGED_ADIF) return;

            let result;
            try {
                result = await importAdifText(message.adif, {
                    knownModesOnly,
                    session: true,
                });
            } catch (error) {
                console.error("Could not add the logged QSO", error);
                notify({
                    type: NotificationType.ERROR,
                    title: "Could not save a logged QSO",
                    message: "It couldn't be saved with your QSOs.",
                });
                return;
            }

            //the QSO the import read, whether or not it was added
            const qso = result.kept[0] ?? result.otherModeQsos[0];
            const title = qso ? `Logged ${qso.senderCall}` : "Logged a QSO";

            let note;
            if (result.added) note = "Added to your QSOs.";
            else if (result.duplicates) note = "Already in your QSOs.";
            else if (result.otherModes) {
                //the mode as logged, as the QSO's is just UNKNOWN
                const mode = qso?.adif.SUBMODE || qso?.adif.MODE || "its mode";
                note = `Not added: ${mode} isn't a known mode (see Settings, Log).`;
            } else note = "Not added: it has no callsign or date.";

            const text = [qso && describeQso(qso), note]
                .filter(Boolean)
                .join(". ");

            if (!result.added) {
                notify({ title, message: text });
                return;
            }

            //a picture of the contact, selected on the map with the path to it
            const options = {
                key: qsoKey(qso.id),
                coordinates: qso.senderLocation?.coordinates,
            };
            const share = shareRef.current;
            const actions = share.canShare
                ? [
                      {
                          label: "Share",
                          onClick: (event) =>
                              share.shareMap({
                                  ...options,
                                  anchor: getAnchor(event),
                              }),
                      },
                  ]
                : [
                      { label: "Copy", onClick: () => share.copyMap(options) },
                      { label: "Save", onClick: () => share.saveMap(options) },
                  ];

            const id = notify({
                title,
                message: text,
                keepOpen: true,
                actions,
            });

            openIds.current = [...openIds.current, id];
            while (openIds.current.length > QSO_NOTIFICATION_LIMIT) {
                dismiss(openIds.current.shift());
            }
        });
    }, [on, knownModesOnly, importAdifText, notify, dismiss]);

    return null;
};
