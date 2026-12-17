#!/usr/bin/env bash
# MIT License
#
# Copyright (c) 2026 Mike Chambers
#
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
#
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
#
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.

# Builds one platform and zips each result with the docs, into release/.
#
# Usage: bash scripts/build/build.sh web|linux|mac|windows
#
# The desktop app has to be built on the system it is for. On Windows, run this
# in Git Bash. Each zip is named by platform, type and version, for example
# release/qsa-dashboard-mac-arm64-dmg-0.86.0.zip
#
# This has to run in bash 3.2, the version that comes with macOS.

set -euo pipefail

APP="qsa-dashboard"
DOCS=(README.md RELEASE.md LICENSE.md)
MAP_FILE="src-tauri/resources/map/world.pmtiles"

cd "$(dirname "${BASH_SOURCE[0]}")/../.."
OUT="$PWD/release"
WORK=""

fail() {
    echo "Error: $*" >&2
    exit 1
}

usage() {
    echo "Usage: bash scripts/build/build.sh web|linux|mac|windows" >&2
    exit 1
}

cleanup() {
    if [ -n "$WORK" ]; then rm -rf "$WORK"; fi
}
trap cleanup EXIT

# the system this is running on, in the names used for the platforms
host_platform() {
    case "$(uname -s)" in
        Darwin) echo mac ;;
        Linux) echo linux ;;
        MINGW* | MSYS* | CYGWIN*) echo windows ;;
        *) echo unknown ;;
    esac
}

# x64 or arm64, from the system Rust builds for by default
host_arch() {
    case "$(rustc -vV | sed -n 's/^host: //p')" in
        x86_64-*) echo x64 ;;
        aarch64-*) echo arm64 ;;
        *) fail "Unknown Rust host. See: rustc -vV" ;;
    esac
}

# make_zip FOLDER ZIP: both are names inside $WORK. Git Bash has no zip
# command, so Windows uses its own tar, which can write zip files
make_zip() {
    (
        cd "$WORK"
        if [ "$HOST" = windows ]; then
            "$(cygpath -S)/tar.exe" -a -c -f "$2" "$1"
        else
            zip -q -r "$2" "$1"
        fi
    )
}

# package TYPE SOURCE NAME: zips SOURCE (a file or folder) with the docs. It is
# called NAME inside the zip
package() {
    local folder="$APP-$1-$VERSION"

    mkdir "$WORK/$folder"
    cp -Rp "$2" "$WORK/$folder/$3"
    cp "${DOCS[@]}" "$WORK/$folder/"

    make_zip "$folder" "$folder.zip"
    mkdir -p "$OUT"
    mv -f "$WORK/$folder.zip" "$OUT/"
    BUILT+=("release/$folder.zip")
}

# package_installer TYPE FOLDER EXTENSION: packages the one installer in FOLDER
package_installer() {
    local files=("$2"/*."$3")

    if [ "${#files[@]}" -ne 1 ] || [ ! -f "${files[0]}" ]; then
        fail "Expected one .$3 file in $2"
    fi
    package "$1" "${files[0]}" "$APP-$1-$VERSION.$3"
}

# clear installers from earlier builds, so an old version can't be packaged
clear_bundles() {
    rm -rf "$1" || fail "Could not clear $1. Is an installer still open?"
}

build_web() {
    npm run build
    package web dist web
}

build_linux() {
    local bundles="src-tauri/target/release/bundle"
    local arch
    arch="$(host_arch)"

    clear_bundles "$bundles"
    npx tauri build --bundles deb,rpm,appimage
    package_installer "linux-$arch-deb" "$bundles/deb" deb
    package_installer "linux-$arch-rpm" "$bundles/rpm" rpm
    package_installer "linux-$arch-appimage" "$bundles/appimage" AppImage
}

build_windows() {
    local bundles="src-tauri/target/release/bundle"
    local arch
    arch="$(host_arch)"

    clear_bundles "$bundles"
    npx tauri build --bundles nsis,msi
    package_installer "windows-$arch-exe" "$bundles/nsis" exe
    package_installer "windows-$arch-msi" "$bundles/msi" msi
}

# build_mac_arch NAME TARGET
build_mac_arch() {
    local bundles="src-tauri/target/$2/release/bundle"

    clear_bundles "$bundles"
    npx tauri build --target "$2" --bundles dmg
    package_installer "mac-$1-dmg" "$bundles/dmg" dmg
}

build_mac() {
    # either kind of Mac can build for both
    rustup target add aarch64-apple-darwin x86_64-apple-darwin
    build_mac_arch arm64 aarch64-apple-darwin
    build_mac_arch intel x86_64-apple-darwin
}

[ "$#" -eq 1 ] || usage
PLATFORM="$1"
HOST="$(host_platform)"

case "$PLATFORM" in
    web) ;;
    linux | mac | windows)
        [ "$PLATFORM" = "$HOST" ] ||
            fail "The $PLATFORM app has to be built on $PLATFORM (this is $HOST)"
        command -v rustc >/dev/null || fail "Rust is not installed"
        [ -f "$MAP_FILE" ] ||
            fail "The offline map is missing. Run: npm run fetch-map -- YYYYMMDD"
        ;;
    *) usage ;;
esac

[ -d node_modules ] || fail "Packages are not installed. Run: npm ci"
[ "$HOST" = windows ] || command -v zip >/dev/null || fail "zip is not installed"

for doc in "${DOCS[@]}"; do
    [ -f "$doc" ] || fail "$doc is missing"
    [ -s "$doc" ] || echo "Warning: $doc is empty" >&2
done

if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo "Warning: there are uncommitted changes, so About will show -dirty" >&2
fi

VERSION="$(node -p "require('./package.json').version")"
WORK="$(mktemp -d)"
BUILT=()

echo "Building $APP $VERSION for $PLATFORM"
"build_$PLATFORM"

echo
echo "Done:"
printf '  %s\n' "${BUILT[@]}"
