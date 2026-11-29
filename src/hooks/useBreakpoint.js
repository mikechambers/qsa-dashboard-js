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

import { Breakpoint } from "@/enums/Breakpoint";
import { useMediaQuery } from "@mantine/hooks";
import { BREAKPOINTS } from "@/theme";

//right from the first render, so phones don't start with the wrong layout
const OPTIONS = { getInitialValueInEffect: false };

//the current Breakpoint. Use this when something renders differently by size.
//To only show or hide something, use Mantine's visibleFrom / hiddenFrom or the
//CSS mixins instead, which don't rerender
export const useBreakpoint = () => {
    const isRegularUp = useMediaQuery(
        `(min-width: ${BREAKPOINTS.sm})`,
        false,
        OPTIONS,
    );
    const isWideUp = useMediaQuery(
        `(min-width: ${BREAKPOINTS.lg})`,
        false,
        OPTIONS,
    );

    if (isWideUp) return Breakpoint.WIDE;
    if (isRegularUp) return Breakpoint.REGULAR;
    return Breakpoint.COMPACT;
};
