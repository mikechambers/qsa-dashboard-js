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

//which grid the map's grid overlay draws. Only one at a time
const GridTypes = {
    MAIDENHEAD: "MAIDENHEAD",
    CQ_ZONES: "CQ_ZONES",
    ITU_ZONES: "ITU_ZONES",
};

export const GridType = Object.freeze({
    ...GridTypes,

    cases: Object.values(GridTypes),
});

//what the UI calls each type: label for the setting, description for the map
//button, and region for one square or zone (an s is added for more than one)
export const GRID_TYPE_INFO = Object.freeze({
    [GridType.MAIDENHEAD]: {
        label: "Maidenhead",
        description: "Grid squares",
        region: "grid",
    },
    [GridType.CQ_ZONES]: {
        label: "CQ",
        description: "CQ zones",
        region: "CQ zone",
    },
    [GridType.ITU_ZONES]: {
        label: "ITU",
        description: "ITU zones",
        region: "ITU zone",
    },
});
