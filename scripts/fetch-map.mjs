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

//Downloads the offline map files for the desktop app into
//src-tauri/resources/map. Needs git and the pmtiles command line tool.
//
//Usage: npm run fetch-map -- YYYYMMDD
//Pick a recent build date from https://maps.protomaps.com/builds

import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAXZOOM = 6;
const ASSETS_REPO = "https://github.com/protomaps/basemaps-assets";
const ASSETS_COMMIT = "028c18f713baecad011301ff7a69acc39bcc2ae7";
const FONTS = ["Noto Sans Regular", "Noto Sans Medium", "Noto Sans Italic"];
const SPRITES = ["white", "black"].flatMap((theme) =>
    [".json", ".png", "@2x.json", "@2x.png"].map((end) => theme + end),
);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src-tauri/resources/map");

const fail = (message) => {
    console.error(message);
    process.exit(1);
};

const run = (command, args) => {
    execFileSync(command, args, { stdio: "inherit" });
};

//fail before downloading anything if a tool is missing
const requireTool = (command, versionArg) => {
    try {
        execFileSync(command, [versionArg], { stdio: "ignore" });
    } catch {
        fail(`Could not run ${command}. Install it and add it to your PATH.`);
    }
};

const build = process.argv[2];
if (!/^\d{8}$/.test(build ?? "")) {
    fail(
        "Usage: npm run fetch-map -- YYYYMMDD (see https://maps.protomaps.com/builds)",
    );
}

requireTool("git", "--version");
requireTool("pmtiles", "version");

const work = mkdtempSync(join(tmpdir(), "map-"));

try {
    mkdirSync(join(OUT, "fonts"), { recursive: true });
    mkdirSync(join(OUT, "sprites"), { recursive: true });

    console.log("Downloading fonts and sprites...");
    const assets = join(work, "assets");
    run("git", ["clone", "-q", ASSETS_REPO, assets]);
    run("git", ["-C", assets, "checkout", "-q", ASSETS_COMMIT]);

    for (const font of FONTS) {
        cpSync(join(assets, "fonts", font), join(OUT, "fonts", font), {
            recursive: true,
        });
    }
    cpSync(join(assets, "fonts/OFL.txt"), join(OUT, "fonts/OFL.txt"));
    for (const sprite of SPRITES) {
        cpSync(
            join(assets, "sprites/v4", sprite),
            join(OUT, "sprites", sprite),
        );
    }

    console.log(`Downloading world tiles, zoom 0-${MAXZOOM}...`);
    run("pmtiles", [
        "extract",
        `https://build.protomaps.com/${build}.pmtiles`,
        join(OUT, "world.pmtiles"),
        `--maxzoom=${MAXZOOM}`,
    ]);

    console.log(`Done: ${OUT}`);
} finally {
    rmSync(work, { recursive: true, force: true });
}
