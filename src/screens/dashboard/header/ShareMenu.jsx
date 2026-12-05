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

import { Button, Menu } from "@mantine/core";
import { IconCopy, IconDownload, IconShare } from "@tabler/icons-react";
import { useMapShare } from "@/hooks/useMapShare";
import { getAnchor } from "@/utils/shareImage";

//button with a menu to share, copy or save a picture of the map, in the
//header on web and desktop. The desktop app also has these in its Map menu
export const ShareMenu = ({ compact = false }) => {
    const { canCapture, canShare, shareMap, copyMap, saveMap } = useMapShare();

    return (
        <Menu position="bottom-end" withinPortal>
            <Menu.Target>
                <Button
                    variant="default"
                    title="Share the map"
                    disabled={!canCapture}
                    //the default padding squeezes an icon on its own
                    px={compact ? "xs" : undefined}
                    leftSection={!compact && <IconShare size={16} />}
                >
                    {compact ? <IconShare size={16} /> : "Share"}
                </Button>
            </Menu.Target>

            <Menu.Dropdown>
                {canShare && (
                    <Menu.Item
                        leftSection={<IconShare size={16} />}
                        onClick={(event) =>
                            shareMap({ anchor: getAnchor(event) })
                        }
                    >
                        Share map image…
                    </Menu.Item>
                )}
                <Menu.Item
                    leftSection={<IconCopy size={16} />}
                    onClick={() => copyMap()}
                >
                    Copy map image
                </Menu.Item>
                <Menu.Item
                    leftSection={<IconDownload size={16} />}
                    onClick={() => saveMap()}
                >
                    Save map image
                </Menu.Item>
            </Menu.Dropdown>
        </Menu>
    );
};
