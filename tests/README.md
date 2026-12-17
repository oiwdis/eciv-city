# ECIV CITY regression checks

Run from the folder that contains `outputs/`. The component tests use Node 24 and the bundled source files. No package installation is required for these tests.

```sh
node outputs/tests/run.mjs
node outputs/tests/package.mjs
```

The separate packaging check reads the release from disk, verifies size budgets and pack wrappers, checks the page policies and local links, and checks the image headers and dimensions of the ten earlier comparison pairs, the traced PNG and all 38 final pairs. It also checks the five MP4s.

The browser tests use Playwright, a locally installed Chrome and the esbuild CLI. The tested tool versions were Playwright Core 1.62.1 and esbuild 0.28.2. Use an existing installation of Playwright or a compatible package that exports `chromium` under the module name `playwright`. Set `NODE_PATH` to the parent directory of that package if necessary. Put esbuild on PATH or set `ESBUILD` to its absolute path. The tests run locally and launch separate temporary browser profiles.

```sh
node outputs/tests/browser.cjs
node outputs/tests/release.cjs
node outputs/tests/graphics.cjs
node outputs/tests/benchmark.cjs 8000
```

- **browser.cjs** bundles the source entry plus `scenarios.js` into a new scratch directory under `work/`. It uses a local link to the asset packs. The isolated build provides controls for setting up encounters, stepping the clock and moving between objectives. `city.cjs` checks street services, moving through doors, floor streaming, glass, vehicle parts and other surface reactions. No test code goes into the game.
- **release.cjs** opens the shipped site from disk. It uses keyboard and pointer events, records the text drawn to the HUD and checks error logs, requests and globals. It checks that the HUD remains readable and that a recording canvas still supports capture after viewing the logo, phone and pause menu. Window focus and machine load can affect the timing of the walking route.
- **graphics.cjs** opens both rendering paths, cycles all four grades, checks that photo controls leave the save intact, and downloads a traced PNG in the native GPU run.
- **benchmark.cjs** measures animation-frame intervals for each preset at a 1440 × 900 desktop viewport with device scale factor 2. Its argument is milliseconds per sample. Run it alone. It writes screenshots and `work/bench.json` under the current directory. It does not change the distributable.

The [final polish measurements](final.json) and [previous four-preset results](maximum.json) are from Chrome on the M5 Air. The [Medium confirmation run](maximum-medium.json) uses 15 seconds per sample. The [older recorded measurements](measurements.json) include the two original benchmark passes, the Medium retest and the additional scene samples.

The component suites exercise exact collision geometry, damage and witness rules, joint recovery, item sockets, animation timing, pose-aware hits, local transactions, objective transitions and saved game data. Locomotion checks use the transformed shoe bones, including heel or toe pivots, at the actual rendered scale. They measure drift within a planted phase. They do not bound errors from all possible transitions or every procedural terrain discontinuity.

The motion data is already compiled. The optional converter in [tools/retarget.mjs](../source/tools/retarget.mjs) can regenerate it from the ASF and AMC files listed in [ASSETS.md](../ASSETS.md).


## Final polish replay

Run one test at a time from the project root, outside the game. The Chrome routes need the same local browser and tools as the original checks.

```sh
node outputs/tests/inputs.cjs doors 45271
node outputs/tests/inputs.cjs story
node outputs/tests/inputs.cjs shops
node outputs/tests/inputs.cjs motors
node outputs/tests/inputs.cjs pursuit
node outputs/tests/inputs.cjs wheel
node outputs/tests/lineup.cjs
node outputs/tests/gallery.cjs
```

- `inputs.cjs` appends [route.js](route.js) to a separate build under `work/final` and pauses its ordinary frame scheduler. The simulation runs in 20 ms ticks between Playwright keyboard and mouse events. Only selected frames are drawn. The route planner observes the geometry and gameplay state. The controls use the game's event handlers. These are automated input tests.
- `doors` starts at the beach with normal traffic. The optional second argument is the sample seed. It chooses 30 distinct door IDs, visits the nearest remaining destination on foot, checks entering and leaving prompts, moves inside and looks for camera intersections. No fixture code is included in this mode.
- [fixtures.js](fixtures.js) is available only in the other activity modes. Each trial can start at a specific location with a specific vehicle, a cleared pursuit and no ambient moving cars. [activities.cjs](activities.cjs) covers services, arcade, storefront, wheel, road vehicles, boat and police response. [story.cjs](story.cjs) drives each objective by input starting from staged mission locations in story order.
- [lineup.cjs](lineup.cjs) runs four 120 Hz vehicle tests. The optional `ECIV_RECORD=1` setting also writes footage to the gallery and needs FFmpeg. The recorded measurements are in [lineup.json](lineup.json).
- [gallery.cjs](gallery.cjs) checks the local review UI and video playback. `node outputs/tests/portraits.cjs after` and `node outputs/tests/streets.cjs after` recapture the new portraits and locations, overwriting those files. Add `waterfront` after the phase in the street command for the three environment pairs. The `before` option needs the archived source and site in `work/final/base`. Run only when intentionally refreshing the evidence.

The macOS [WKWebView probe](webkit.swift) uses an ephemeral data store and injects a test observer into that view only. It runs in a separate, translucent window for the duration of the probe. Review the stage logs for completed startup, changed station, speed, map, completed still, grade, restored play and GL errors. For another run with a recent macOS SDK use

```sh
mkdir -p work/final
swiftc outputs/tests/webkit.swift -o work/final/wk
work/final/wk
```

The browser tests and the Swift probe are excluded from `site`. No player save from an existing browser profile is required.


The [release manifest](../ASSETS.sha256) covers the playable site and the final review package. To check the archived files from the `outputs` directory, use `shasum -a 256 -c ASSETS.sha256`. Rebuilding the bundle or recapturing an image changes its digest.

## Gameplay Round 2

Run the [component runner](run.mjs) to include crew, social, reports and banks. [reports.mjs](reports.mjs) is the witness-only development check. None of these tests, media controls or staging functions are shipped. The following commands assume a desktop Chrome installation, Playwright on NODE_PATH and esbuild on PATH or in ESBUILD. Run from the project root. Use a quiet desktop and keep Chrome in focus for timing.

```sh
node outputs/tests/run.mjs
node outputs/tests/package.mjs
node outputs/tests/welcome.cjs
node outputs/tests/round2.cjs people unseen witness loot interrupt officer
node outputs/tests/round2.cjs variants
node outputs/tests/round2.cjs bank
node outputs/tests/round2.cjs story third
node outputs/tests/round2.cjs intro meet aim jobs
node outputs/tests/inputs.cjs pursuit --visible
node outputs/tests/inputs.cjs story --visible
node outputs/tests/browser.cjs
node outputs/tests/fullscreen.cjs 7000
```

The **welcome** and **fullscreen** runs use the local release. The benchmark records the bundle SHA-256, active display, renderer, focus, movement checks, sample intervals and aggregate statistics. The **round2** suite writes its isolated bundle to `work/round2/reel`. The recorder reads live canvases and the Web Audio mix. It uses no microphone. Positions, population, a parked vehicle, a legacy save, fallen actors and near-expiry clocks are test fixtures. Controls go through the normal Chrome page. In the guide run, the existing route planner supplies walking directions and the harness presses movement keys. Real-time traffic or a collision may change a run.

The older pursuit and campaign routes use the fixed-step input harness. In the campaign, each actual contact is temporarily positioned at the corresponding route start. The test sets the waypoint, accepts an offer with E, completes objectives and checks the receipt. The first six jobs and new seventh chapter run in separate sessions. The supplemental `browser.cjs` suite is headless.

The capture scripts overwrite this round's JPGs. `node outputs/tests/film.cjs` uses local ffmpeg and ffprobe to assemble the eight recorded takes and update `chapters.js`. `node outputs/tests/review-round2.cjs` validates the full gallery, seeking and the still viewer. Rerendering changes the media checksums. Check the original distribution with `cd outputs && shasum -a 256 -c ASSETS.sha256`. See [the report](../RESULTS.md) and [recorded runs](logs/round2/).

## Windows

Run from the folder containing `outputs/` with Node 24, the Playwright module, the locally installed desktop Chrome, esbuild in `PATH` or `ESBUILD` and FFmpeg with ffprobe. Use an isolated profile and keep the Chrome window in front. Run these commands sequentially. The recording and benchmark scripts overwrite their corresponding review files. Only the QA entry points create test harnesses in `work/windows`. The site has no runtime test modes.

```sh
node outputs/tests/run.mjs
node outputs/tests/browser.cjs
node outputs/tests/windows.cjs outside inside crash vault dive upper car ball eject
node outputs/tests/windows.cjs cameras
node outputs/tests/window-film.cjs
node outputs/tests/windows-fps.cjs 7000
node outputs/tests/glass-stress.cjs
node outputs/tests/review-windows.cjs
node outputs/tests/package.mjs
```

- The component runner executes 24 suites including [crossing](crossing.mjs), [window rays](window-rays.mjs), [shards](shards.mjs), and [the cabin](cabin.mjs). The city-wide probe tests use the production world data and a minimal test scene. A furniture or prop contact before a pane is permitted. Unexpected facade barriers and missed panes fail.
- [windows.cjs](windows.cjs) bundles the production game modules with [test-only recording and setup](window-stage.js) outside the site. This fixture positions the actor, chooses a floor, supplies vehicles and ammo, clears unrelated nearby actors and fixes daylight. It places a stationary passerby for the outbound event. The inbound guard is part of the generated bank. It disables blood in these takes. The fixture reads the event order, damage, occupancy, shard statistics and post-action state. Keyboard and mouse events are generated by Playwright against a focused desktop Chrome window. It does not call the crossing or combat functions to perform the recorded actions.
- [screen.cjs](screen.cjs) checks desktop window state, visibility, focus, errors and page requests. [window-film.cjs](window-film.cjs) converts the recorded canvas and Web Audio streams to individual MP4 files. [review-windows.cjs](review-windows.cjs) uses the gallery links and decodes the media in Chrome.
- [windows-fps.cjs](windows-fps.cjs) launches the release through its own index file. It checks the GPU, each preset, station changes while seated, screen visibility, movement between pictures and raw frame intervals. [windows-fps.json](windows-fps.json) preserves the intervals and the release bundle digest. It covers separate walks and drives. Repeat the same benchmark after any rebuild to refresh the digest.
- [glass-stress.cjs](glass-stress.cjs) runs a separate minified QA build at the default preset with normal traffic, witnesses, player input and audio. [The stress driver](glass-stress.js) adds a pair of impacts on up to 20 nearby panes per second while the mouse is held. The eight-second sample excludes loading, video encoding and screenshots. [glass-stress.json](glass-stress.json) records animation intervals, the slowest rolling 60-frame rate, focus and peak pool occupancy. This deliberately amplified test is separate from the stock release measurements. The Afterlight rerun adds a startup warm-up and rejects any paused frames, a stalled game clock or inactive shards. The latest samples are in [the expansion logs](logs/expansion/).
- [Current report](../RESULTS.md) and [test logs](logs/windows/).

## Afterlight expansion

The visible capture scripts use a fresh Chrome profile in full screen on the active display. Leave Chrome in front. Only run one capture or benchmark at a time. These commands are run from the folder containing `outputs`. Use a local Playwright installation and set `ESBUILD` or make esbuild available on the command path. To redirect earlier screenshot suites to a scratch folder when retesting, set `ECIV_CAPTURE_DIR`. Leave it unset for the release gallery.

```sh
node outputs/tests/run.mjs
node outputs/tests/expansion-boot.cjs
node outputs/tests/expansion.cjs map atlas vendor stunt race taxi districts
node outputs/tests/expansion.cjs switch phone shops cashpoint storage hospital policeStation
node outputs/tests/expansion.cjs nightstorm crowd pursuit swim craft
node outputs/tests/expansion.cjs bystanders radio
node outputs/tests/expansion.cjs coast
node outputs/tests/expansion.cjs vista-boardwalk vista-towers
node outputs/tests/expansion.cjs saga
node outputs/tests/expansion.cjs saga deposit-loud
node outputs/tests/expansion.cjs drive traffic beach keys suburbs rough country swamp port loop airport
for road in beach country keys suburbs rough swamp airport port loop; do node outputs/tests/expansion.cjs drive "live-$road"; done
node outputs/tests/state-bench.cjs 4000 1 0,1,2,3,4,5,6,7,8 finalmed
node outputs/tests/state-bench.cjs 4000 1 9,10,11,12 finalstress
node outputs/tests/state-bench.cjs 4000 0,2,3 all finalother
node outputs/tests/safari-smoke.cjs
node outputs/tests/expansion-film.cjs
node outputs/tests/expansion-gallery.mjs
node outputs/tests/review-expansion.cjs
node outputs/tests/package.mjs
```

- The current component test runner executes 31 suites. `region.mjs` covers sampled land, road continuity, interior routing, obstructions and cell residency. `motors.mjs` covers the new vehicle specifications and movement. `saga.mjs` covers the campaign, both bank plans, encounter outcomes, territory, checkpoint recovery and side activities. `life.mjs` exercises version migration and round trips through two independently constructed worlds.
- `expansion-boot.cjs` uses the shipped site exactly as distributed and installs a previous-format save in the disposable profile. `expansion.cjs` builds a separate copy with the requested scene setup and canvas recorder. The scripts print missed cases and exit with a failure code. You can rerun a single slug or a prefix, for example `saga story-09` or `district-keys`. The drive script reads car position for steering and sends real key transitions. The road continuity runs disable ambient traffic at staging. The traffic case is separate. The additional `live-` trips keep traffic active, yield to predicted crossings, use fresh profiles and skip recording during the drive.
- The performance recipe builds a separate minified entry with scene setup and read-only counters. Parameters select milliseconds, preset indices, location indices and a filename suffix. It logs raw animation frame times to `work/expansion/fps-SUFFIX.json` without recording video. It checks focus, fullscreen status, advancement of the game clock and the requested scene conditions.
- `safari-smoke.cjs` is for macOS. It opens installed Safari on an ephemeral loopback URL with a second local observer script. The observer sends synthetic controls, checks rendering and saves, then reports to the loopback process. This observer is never distributed inside `site`.
- The recordings in `work/expansion` use canvas and generated audio. The film exporter uses local FFmpeg and ffprobe. The gallery generator uses macOS sips for previews. Both these utilities can replace review files. The release inspection and media replay check the complete output separately. See [the latest results](../RESULTS.md).

## Interface overhaul

Run the following checks individually from the project root. The browser commands use the same installation as the previous suites. Keep the desktop focused during headed checks. `ui-review.cjs` uses an isolated local copy and a disposable save. `ui-performance.cjs` opens the actual distributed HTML.

```sh
node outputs/tests/run.mjs
node outputs/tests/inputs.cjs prompts --visible
node outputs/tests/ui-review.cjs tour settings apps reload
node outputs/tests/ui-review.cjs layout
node outputs/tests/ui-review.cjs contrast
node outputs/tests/release.cjs
node outputs/tests/review-ui.cjs
node outputs/tests/ui-performance.cjs 7500
node outputs/tests/package.mjs
```

- [Input and tokens](ui-input.mjs) tests navigation, synthetic controller input and text contrast against the four opaque background tokens. No hardware controller is needed. [Handset](handset.mjs) and [map](map-ui.mjs) test action and layout combinations with production code.
- [Tour](ui-tour.cjs) uses browser-sent keyboard, mouse and wheel input, read-only state checks and labels for locating the buttons. See the [route report](logs/ui/tour.md). For a new recording, run `node outputs/tests/ui-review.cjs tour film` followed by `node outputs/tests/ui-tour.cjs`. The latter replaces the walkthrough using the local FFmpeg installation. The recorder captures compositor frames and the game's audio output.
- [Layout](ui-layout.cjs) first runs at the native Retina viewport, then uses browser viewport overrides for the requested desktop sizes and 4K. It temporarily instruments the HUD context in the isolated copy to measure steady-state axis-aligned text with the browser's own font metrics. It checks camera panel bounds and tests the phone, a Jobs filter, Settings and Camera by mouse and keyboard for each combination. Measurements cover the selected states and skip intentional decorative rotated map lettering.
- [Contrast](ui-contrast.cjs) inspects glyph positions on the canvas immediately before each opaque text draw. It samples the actual background color under the letters over white and black backdrops at three scale settings. It uses the same scene list as the layout test. Rotated and translucent text, video backgrounds in motion and operating system controls need separate inspection.
- [Performance](ui-performance.cjs) uses a temporary save with intro complete and no preset value. The test verifies that Medium was selected. A one-frame text observer checks the active screen before and after each sample. During collection only unmodified page drawing and the animation frame clock are active. The test checks focus and records every interval in `work/ui/performance.json`.
- The before and after captures use [scene fixtures](ui-scenes.js) to position the same controls on repeatable gameplay backgrounds. `node outputs/tests/ui-review.cjs after` refreshes the main set. For additional pages append `war den load display audio input gameplay access chat call confirm filtered` in a second run. Use `before` with the archived source and site stored in `work/ui/original` for the previous interface. Include `war den` in a second before run. The loader capture waits at the genuine 88% city build stage. New pages are identified separately in the gallery. Set `ECIV_CAPTURE_DIR` to a scratch directory to preserve the published JPEGs.
- The [older regression routes](logs/ui/regression.md) use their original save and scene setups. The shared [staging helper](stage-shell.cjs) copies the logo and loading image with the local page. Fixtures, recorder APIs, screen injection, controller simulation, and test observers are excluded from the release.

