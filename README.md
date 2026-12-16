# QSA Dashboard

QSA Dashboard is a cross-platform desktop and web based dashboard created by Mike Chambers (W6MSH) for tracking realtime amateur radio signal propagation for digital modes.

It provides insight into how your signal is propagating, as well as antenna performance and band conditions for the station you are tracking. In addition, on the desktop it integrates with WJST-X to track and make contacts.

You can install and rn it locally (web or desktop) as well as use it at [https://w6msh.mikechambers.com/](https://w6msh.mikechambers.com/).

Data is sourced via MQTT feed from [PSKReporter](https://www.mqtt.pskreporter.info/), as well as directly from [WSJT-X](https://wsjtx.github.io/wsjtx/index.html) on desktop.

[![Overview screenshot](images/overview.png)](images/overview.png?raw=true)

<a href="images/wsjt-x.png"><img src="images/wsjt-x.png" height="120" alt="WSJT-X screenshot"></a>
<a href="images/grid.png"><img src="images/grid.png" height="120" alt="Grid overlay screenshot"></a>
<a href="images/filters.png"><img src="images/filters.png" height="120" alt="Filters screenshot"></a>
<a href="images/collapsed.png"><img src="images/collapsed.png" height="120" alt="Collapsed screenshot"></a>
<a href="images/darkmode.png"><img src="images/darkmode.png" height="120" alt="Dark mode screenshot"></a>
<a href="images/share.png"><img src="images/share.png" height="120" alt="Share image screenshot"></a>
<a href="images/settings.png"><img src="images/settings.png" height="120" alt="Settings screenshot"></a>
<a href="images/mobile.png"><img src="images/mobile.png" height="120" alt="Mobile screenshot"></a>

[Screenshots](images/)

## Features

### Web

- Realtime Spots (TX), who hears you, including location, distance and strength
- Realtime Spots (RX), who you hear (as reported to PSKReporter), including location, distance and strength
- Track furthest TX / RX distances on map
- Plot spots on world map
- Import your log (ADIF), and show your QSOs on the map and in the table
- Maidenhead grid squares, CQ zones or ITU zones on the map, with the ones you have worked filled in
- Filter data
- Light / dark modes

### Desktop

All of the above and:

- Mac, Windows and Linux desktop client
- WSJT-X integration (direct and multicast).
- Spots (RX) directly from your radio's decodes (with WSJT-X integration)
- Realtime CQ calls and mapping (with WSJT-X integration)
- See CQs from grids you haven't worked (with WSJT-X integration and an imported log)
- Reply to a CQ from the app (with WSJT-X integration)
- See the station you are working (with WSJT-X integration)
- Add contacts logged in WSJT-X to your QSOs automatically (with WSJT-X integration)

## Supported Digital Modes

- FT8
- FT4
- JS8
- VARAC
- CW
- MFSK
- JT9
- JT65
- PSK31
- PSK63
- RTTY
- SSB
- OLIVIA

Spots in any other mode are still shown, with the mode listed as UNKNOWN.

## Running

### Web

You can use the hosted web version at [https://w6msh.mikechambers.com/](https://w6msh.mikechambers.com/).

#### Requirements

- [Node.js](https://nodejs.org) 22.22 or newer (24 LTS recommended)
- Online connection

#### Run Locally

```
$ cd qsa-dashboard-js
$ npm install
$ npm run dev
```

This will launch via the dev server, with the local post printed out in the terminal.

### Desktop

Download the desktop executable for your system from the [releases page](https://github.com/mikechambers/qsa-dashboard-js/releases).

## Building

### Web

#### Requirements

- [Node.js](https://nodejs.org) 22.22 or newer (24 LTS recommended)
- Online connection

#### Run Dev Server Locally

Download the zip file, or clone via git.

```
$ cd qsa-dashboard-js
$ npm install
$ npm run dev
```

Then point your browser to the dev url (printed out in terminal when you run it).

#### Build Production Server

```
$ npm run build
```

This writes a static site to the `dist` folder, which you can host on any web server. Serve it from the root of the domain, and have the server return `index.html` for paths that don't match a file, so that links such as `/dashboard/W6MSH/FN31` work.

To check the build locally before you upload it:

```
$ npm run preview
```

### Desktop

#### Requirements

- [Node.js](https://nodejs.org) 22.22 or newer (24 LTS recommended)
- [Rust](https://rustup.rs) 1.90 or newer
- The [Tauri system requirements](https://v2.tauri.app/start/prerequisites/) for your system (Xcode Command Line Tools on Mac, C++ Build Tools and WebView2 on Windows, WebKitGTK and other packages on Linux)
- `git` and the [pmtiles command line tool](https://github.com/protomaps/go-pmtiles/releases), to download the offline map (see [Sync Offline Maps](#sync-offline-maps))
- Online connection

#### Initialize Project

```
$ cd qsa-dashboard-js
$ npm install
```

#### Sync Offline Maps

The desktop app includes map files from [Protomaps](https://protomaps.com), used when **Use offline map** is on in **Settings** > **Map**. They are not checked into git, so you need to download them before you build the desktop app.

1. Find the date of a recent map build on the [Protomaps builds page](https://maps.protomaps.com/builds/). The date is the file name, so for `20261216.pmtiles` it is `20261216`. You don't need to download the file, as the script gets only the part it needs. Most builds are deleted after about a week, so use one from the top of the list.
2. Run the script with that date, in place of `YYYYMMDD`:

```
$ npm run fetch-map -- YYYYMMDD
```

The files are saved to `src-tauri/resources/map`. Running the script again replaces the tiles.

To change how much detail is included, edit `MAXZOOM` in `scripts/fetch-map.mjs`. The default is 6, and each additional level roughly doubles the size of the tiles.

#### Build App icons

All of the icons are built from one file, `design/icon.svg`. To change the icon, edit that file and then run:

```
$ npm run icons
```

This replaces the desktop app icons in `src-tauri/icons` and the website icon, `public/favicon.svg`. Don't edit those by hand, as they are overwritten.

#### Build Zone data

The CQ and ITU zone borders (`src/data/cqZones.json` and `src/data/ituZones.json`) are made from [hamradio-zones-geojson](https://github.com/HB9HIL/hamradio-zones-geojson), pinned to a specific commit (`SOURCE_COMMIT` in `scripts/make-zones.mjs`). The script simplifies the borders and saves them as [TopoJSON](https://github.com/topojson/topojson-specification), about 50 KB each. The app loads each file only when that grid is turned on. To build them:

```
$ npm run zones
```

#### Run in development

```
$ npx tauri dev
```

#### Build the app

Run the steps to run in development mode and then run:

```
$ npx tauri build
```

The app and installers are written to `src-tauri/target/release/bundle`.

## Usage

### Enter station details

On first launch, you will be prompted to enter your station details.

- _Callsign_ **(required)** : Your amateur radio call sign, or the callsign that you plan to track.
- _Grid Location_ Your [maidenhead grid location](https://www.levinecentral.com/ham/grid_square.php) (4 - 6 chars), used to show your location on the map, determine distance and display propagation routes. It is optional, but without it there is no home marker, path line or distance rings.

Once you have entered your station details, click "Update station" to load the dashboard.

The dashboard URL includes your callsign and grid (for example `/dashboard/W6MSH/FN31`), so you can bookmark or share it.

### Demo mode

If you want to play around without transmitting, turn on **Add mock spots** (under **Settings** > **Misc**), which will prepopulate the app with mock spots.

### Begin transmitting on supported digital modes

Data is obtained from a live feed of propagation submissions to [PSKReporter](https://www.mqtt.pskreporter.info/), as well as WSJT-X if configured on desktop.

You do not need any particular app to transmit, as long as you are transmitting a supported digital mode.

All that is required is that the receiver is using an app that reports viewed transmissions to PSKReporter (and the app has the reporting enabled).

### Interact with and filter data

Spots are shown from your point of view:

- **Spots (TX)**: stations that heard you.
- **Spots (RX)**: stations you heard.
- **QSOs**: contacts in your log (see [Import your log](#import-your-log)).

In web mode, both kinds of spots come from PSKReporter. RX spots only appear if the app you receive with reports to PSKReporter.

Data is retained per session. For each station and band, only the latest report is kept, up to 3,000 TX and 3,000 RX (the least recently heard drop off).

You can hover over a spot in the table or on the map to select it, and its details will be displayed. Click it to pin the selection, so it stays selected when you move away.

### Reset the session

A session starts when the app opens, and the **Session** timer shows how long it has been running. To start a new one, click the timer, or choose **Reset Session…** (from the table's **…** menu, or the **Spots** menu on desktop). This deletes all TX and RX spots and restarts the timer, so the summaries start fresh. Your QSOs are kept.

The table has a tab for each type: All, TX, RX, CQ and QSO. CQ needs the desktop app with WSJT-X.

### Import your log

Import your ADIF QSO log files (`.adi` or `.adif`) to see your contacts alongside your spots.

- **Web**: in the table's **…** menu, choose **Import ADIF…**.
- **Desktop**: choose **File** > **Import ADIF…**.

You can import the same log again later. QSOs you already have (same callsign, band, mode and time, to the minute) are skipped, so only new ones are added. By default, only QSOs in the [supported modes](#supported-modes) are imported (see **Known modes only** under [Log settings](#log)).

QSOs are saved on your computer and kept between visits. Unlike spots, they don't time out, but the filters apply to them the same way.

### WSJT-X (desktop app)

Connect the desktop app to WSJT-X to see the stations you are hearing, along with who hears you.

#### Direct or multicast

There is no setting for this. The address you enter decides it:

- **Direct**: a normal address, such as `127.0.0.1` (the default). The dashboard is the only program receiving from WSJT-X.
- **Multicast**: a multicast address, from `224.0.0.0` to `239.255.255.255` (such as `239.255.0.1`). The dashboard shares WSJT-X with other programs, such as a logger.

In both cases, the address and port must be the same in WSJT-X and in the dashboard. The WSJT-X settings are under **Settings** > **Reporting** > **UDP Server**. Turn on **Accept UDP requests** there if you want to reply to CQs from the dashboard.

#### Direct

|     SETTING | WSJT-X                             | DASHBOARD                |
| ----------: | ---------------------------------- | ------------------------ |
| **Address** | **UDP Server**: `127.0.0.1`        | **Address**: `127.0.0.1` |
|    **Port** | **UDP Server port number**: `2237` | **Port**: `2237`         |

If WSJT-X is on another computer, use the network address of the computer running the dashboard in both places, instead of `127.0.0.1`.

Only one program can listen on a direct address and port. If another already is, the dashboard shows that the port is in use.

#### Multicast

Pick a multicast address, such as `239.255.0.1`, and use it everywhere.

|     SETTING | WSJT-X                             | DASHBOARD                  |
| ----------: | ---------------------------------- | -------------------------- |
| **Address** | **UDP Server**: `239.255.0.1`      | **Address**: `239.255.0.1` |
|    **Port** | **UDP Server port number**: `2237` | **Port**: `2237`           |

Set each of the other programs to the same address and port.

#### Connect the dashboard

1. Open **Settings** and select **WSJT-X**.
2. Turn on **Connect to WSJT-X** (it is off by default).
3. If your address or port are not the defaults (`127.0.0.1` and `2237`), enter them and click **Update connection**.

The status below the button shows **Connected** once messages arrive from WSJT-X. If it stays on **Waiting for WSJT-X**, check that WSJT-X is running, that the address and port match, and that a firewall is not blocking the messages.

#### What you will see

When connected, Spots (RX) come from WSJT-X's decodes instead of PSKReporter, and you will also see:

- **CQ** : those calling CQ on your current band.
- **+** : Q call from a grid you have not worked before.

#### Reply to a CQ

Click a CQ station, then click **Reply**. This is the same as double clicking its message in WSJT-X.

> **Warning:** Reply can put your radio on the air. Only click it if you are ready to transmit.

If nothing happens, check that **Accept UDP requests** is on within WSJT-X. If WSJT-X selects the station but does not transmit, press **Enable Tx** in WSJT-X.

#### Log contacts

When you log a QSO in WSJT-X, the dashboard adds it to your QSOs and shows a notification. QSOs logged this session have a white dot in their diamond, on the map and in the table (a **+** instead when the grid is on and it's a grid square or zone you hadn't worked before), and the **QSOs** summary counts them and selects the last one when clicked. With the grid on, the summary also shows how many grid squares (or CQ or ITU zones) you worked for the first time this session, on any band.

This is on by default. Turn off **Log contacts** under **Settings** > **WSJT-X** to stop it.

### Filters

Use the filter bar to narrow what is shown across summaries, the map and table. Filters apply right away, to everything on the dashboard: the table, map and summary.

### Settings

Open settings with the **Settings** button in the web version. In the desktop app, choose **Settings** from the menu.

## Notes

- Distance rings (especially large ones) can look distorted on the map due to how the map is projected
- The desktop app supports only one WSJT-X instance at a time. It uses the first one it hears and ignores any other, with a notice. To switch, close the one in use.
- Lines to stations across the antimeridian (for example, California to Japan) show a small gap at the 180° line
- Sharing the map image on the web needs a browser that can share files, such as Safari, Chrome or Edge. Firefox on desktop doesn't support this yet, so it offers only Copy and Download

## Development

The tests use [Vitest](https://vitest.dev). Run them with:

```
$ npm test
```

## Building for Release

Steps for building for release can be found on the [wiki](https://github.com/mikechambers/qsa-dashboard-js/wiki/Release).

## Questions, Feature Requests, Feedback

If you have any questions, feature requests, issues or need help please post on the [issues page](https://github.com/mikechambers/qsa-dashboard-js/issues).

## Acknowledgements

Data is obtained from a live feed of propagation submissions to [mqtt.pskreporter.info](https://www.mqtt.pskreporter.info/), from data submitted to [PSKReporter](https://pskreporter.info).

Built with [React](https://react.dev), [Mantine](https://mantine.dev), [MapLibre GL JS](https://maplibre.org), [Turf.js](https://turfjs.org) for the distance rings and path lines, and the [ham2k](https://github.com/ham2k) libraries for DXCC and grid / distance calculations. Callsign country data is from [Amateur Radio Country Files](https://www.country-files.com) by Jim Reisert (AD1C), via the Ham2K library. CQ and ITU zone borders are from [hamradio-zones-geojson](https://github.com/HB9HIL/hamradio-zones-geojson) by HB9HIL. Online map styles (the web version, and the desktop app by default) are from [maptoolkit](https://www.maptoolkit.com), using [OpenStreetMap](https://www.openstreetmap.org/copyright) data.

Also uses [MQTT.js](https://github.com/mqttjs/MQTT.js), [Vite](https://vite.dev), [React Router](https://reactrouter.com), [Recharts](https://recharts.org), [TanStack Virtual](https://tanstack.com/virtual), [Embla Carousel](https://www.embla-carousel.com), [Tabler Icons](https://tabler.io/icons) and the [Roboto Mono](https://github.com/googlefonts/RobotoMono) font.

The desktop app is built with [Tauri](https://tauri.app). Its offline map uses tiles, styles and icons from [Protomaps](https://protomaps.com), read with [PMTiles](https://github.com/protomaps/PMTiles), with data from [OpenStreetMap](https://www.openstreetmap.org/copyright) and [Natural Earth](https://www.naturalearthdata.com). Some map icons are from [Tangram](https://github.com/tangrams/icons). Map labels use the Noto Sans font, under the [SIL Open Font License](https://openfontlicense.org).

The desktop app's RX and CQ stations can come from [WSJT-X](https://wsjt.sourceforge.io), by Joe Taylor (K1JT) and the WSJT development team.

The full third-party license notices are in the app, under **About → Third-party licenses**.

## License

Project released under a [MIT License](LICENSE.md).

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE.md)
