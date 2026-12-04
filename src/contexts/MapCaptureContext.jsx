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

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

//lets anything in the app take a picture of the map, though the map is only
//on the dashboard. The map registers how to take one while it is shown. To
//share, copy or save one, use useMapShare, which says how it went.
//
//  const { canCapture, captureMap } = useMapCapture();
//  const { blob, caption } = await captureMap(); //PNG, and what it shows
//
//  //a picture of one spot or QSO: it is selected and the map fits the path
//  //to it, then both go back to how they were
//  await captureMap({ key, coordinates });
//
//canCapture is false while there is no map (another screen, or it failed)
const MapCaptureContext = createContext(null);

export function MapCaptureProvider({ children }) {
    const captureRef = useRef(null);
    const [canCapture, setCanCapture] = useState(false);

    const register = useCallback((capture) => {
        captureRef.current = capture;
        setCanCapture(!!capture);
    }, []);

    const captureMap = useCallback(async (options) => {
        if (!captureRef.current) {
            throw new Error("The map isn't shown");
        }
        return captureRef.current(options);
    }, []);

    const value = useMemo(
        () => ({ canCapture, captureMap, register }),
        [canCapture, captureMap, register],
    );

    return (
        <MapCaptureContext.Provider value={value}>
            {children}
        </MapCaptureContext.Provider>
    );
}

export function useMapCapture() {
    return useContext(MapCaptureContext);
}

//used by the map to say how to take a picture of it. capture is undefined
//while it can't
export function useRegisterMapCapture(capture) {
    const { register } = useMapCapture();

    useEffect(() => {
        register(capture);
        return () => register(undefined);
    }, [capture, register]);
}
