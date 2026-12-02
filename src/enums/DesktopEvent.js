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

//events the desktop app's Rust code sends to the web app. The names must match
//the ones in Rust (see each)
const DesktopEvents = {
    //a message from WSJT-X (EVENT in listener.rs)
    WSJTX_MESSAGE: "WSJTX_MESSAGE",
    //a second WSJT-X is sending, and being ignored (IGNORED_EVENT in listener.rs)
    WSJTX_IGNORED: "WSJTX_IGNORED",
    //a menu item that opens a screen was chosen (NAVIGATE_EVENT in menu.rs)
    MENU_NAVIGATE: "MENU_NAVIGATE",
    //the file chosen with Import ADIF, as { name, text } or { name, error }.
    //latin1 is set when the file isn't UTF-8 and text has one character per
    //byte
    //(ADIF_EVENT in menu.rs)
    ADIF_FILE: "ADIF_FILE",
    //a menu item that does something, with its id (see MENU_ACTIONS in
    //utils/menu.js)
    //(ACTION_EVENT in menu.rs)
    MENU_ACTION: "MENU_ACTION",
};

export const DesktopEvent = Object.freeze({
    ...DesktopEvents,
});
