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

//the alert sound: two short rising tones, made in code so there is no file
//to bundle.
//
//Browsers (and the webviews the desktop app runs in) don't play sound until
//the user has clicked or typed in the page. unlockAlertSound() must be called
//from a click or key handler to allow it. listenForAlertSoundUnlock() does
//that on the first click or key press anywhere, for when the alert is already
//on at launch

//each tone: its pitch in Hz and when it starts, in seconds
const TONES = [
    { frequency: 880, start: 0 },
    { frequency: 1320, start: 0.14 },
];
const TONE_LENGTH = 0.12;
const VOLUME = 0.2;

let context;

const getContext = () => {
    if (!context) {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        if (!AudioContext) return;
        context = new AudioContext();
    }
    return context;
};

//call from a click or key handler, so the sound is allowed to play later
export function unlockAlertSound() {
    const ctx = getContext();
    if (ctx?.state === "suspended") {
        ctx.resume().catch(() => {});
    }
}

//unlocks the sound on the first click or key press anywhere. Returns a
//function that stops listening
export function listenForAlertSoundUnlock() {
    const events = ["pointerdown", "keydown"];
    const unlock = () => {
        unlockAlertSound();
        stop();
    };
    const stop = () =>
        events.forEach((e) => window.removeEventListener(e, unlock, true));

    if (getContext()?.state === "running") return () => {};

    events.forEach((e) => window.addEventListener(e, unlock, true));
    return stop;
}

//plays the alert. Does nothing if sound isn't allowed yet
export function playAlertSound() {
    const ctx = getContext();
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;
    for (const { frequency, start } of TONES) {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        //a quick fade in and out, so the tone doesn't click
        const t = now + start;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(VOLUME, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + TONE_LENGTH);

        oscillator.connect(gain).connect(ctx.destination);
        oscillator.start(t);
        oscillator.stop(t + TONE_LENGTH);
    }
}
