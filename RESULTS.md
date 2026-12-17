# Eciv City · Interface overhaul

[Play locally](site/index.html) · [Browse 74 screens](screenshots/ui/index.html) · [Compare Jobs](screenshots/ui/index.html#/jobs) · [Watch the 46-second walkthrough](screenshots/ui/walkthrough.mp4) · [Asset register](ASSETS.md)

Keep the `site` folder together and open `index.html` in desktop Chrome or Safari. Press **Enter** for the highlighted action. New players can meet Tess or press **K** to skip First Steps. **M** opens the phone, **J** jumps directly to Jobs and **Esc** returns one level.

![Phone Jobs showing a full assignment, portrait, district, difficulty and reward](screenshots/ui/after-jobs.jpg)

## Design and screen changes

The interface uses a deep navy base, warm white text, mint focus, gold rewards and coral warnings. The coast emblem and slanted lettering share one vector design. The loading screen uses a local SVG. The in-game interface draws the same paths directly so Chrome can record the game from disk. A system type family supplies the interface with an optional local heavy display face. Illustrations, icons, portraits, blips, button geometry, spacing, keyboard focus and controller input share a [local toolkit](source/README.md#interface). The world and existing asset packs are retained.

The [comparison viewer](screenshots/ui/index.html) has a note on every page. Select Before, Split or After, drag the divider, or open the full-size image. There are **55 matched pairs and 19 new screens**, for 129 native 3420 × 1970 captures. New screens have no historical equivalent. The captures use the original and updated code in separate review builds, including staged menu states and gameplay overlays. The same street can appear behind different examples. The extra [territory view](screenshots/ui/index.html#/territory) compares the earlier atlas with the new layer enabled. The [door prompt](screenshots/ui/index.html#/enter), [equipment readout](screenshots/ui/index.html#/ammo) and [vehicle instrument panel](screenshots/ui/index.html#/car) use the corresponding gameplay camera. The loader is held at 88% in the review build to capture it. The video uses one continuous keyboard and mouse route with the game’s audio.

| Area | Before | Current behavior |
| --- | --- | --- |
| [Title](screenshots/ui/index.html#/title) and [loading](screenshots/ui/index.html#/loading) | Street-level title view and a text progress screen | An in-engine flight above Sunwash, local district photography from gameplay, rotating tips and progress. Continue shows the active courier. Starting over requires confirmation. |
| [Pause](screenshots/ui/index.html#/pause) and progress | Simple action list | The paused world softens behind district artwork, the courier, wallet and chapter count. Missions & stats links to both story systems and six progress totals. Save / Load, load confirmation, quit and reset explain the single-slot behavior. |
| [Settings](screenshots/ui/index.html#/settings), [controls](screenshots/ui/index.html#/controls) and credits | One combined preference list and a compact key reference | Graphics, Display, Audio, Controls, Gameplay and Accessibility have explanations and live values. UI scale is adjustable from 80 to 130%. Includes normal, large and extra-large speech, patterned territory colors, invert look, HUD fade and reduced motion. Seven credits pages list 53 entries. |
| [Phone](screenshots/ui/index.html#/phone) | Separate menu lists | A framed handset with original wallpaper, a status clock, app badges, four-column grid, dock, home indicator and animated entrance and exit. |
| [Jobs](screenshots/ui/index.html#/jobs) | A text-oriented contract list | The featured card shows the giver, illustrated location, difficulty, distance, reward and current eligibility. Filter by Story, Side, Gang or Races. Start an eligible harbor assignment, arrange a meeting for an Afterlight chapter, route to a contact or choose an ally. Active assignments have an end confirmation. |
| [Contacts](screenshots/ui/index.html#/contacts), [Messages](screenshots/ui/index.html#/mail) and calls | Text lists | Illustrated contact cards, voice blips, timestamped bubbles, conversation history, routing and hang-up controls. |
| [Sandwire](screenshots/ui/index.html#/feed), Bank, Properties and Delivery | Feed list and separate services | Illustrated posts with session reactions, a balance card and ATM route, property cards and a vehicle list limited to owned models. Delivery and purchases have review steps. Camera opens the photo controls and returns to the phone. |
| [Map](screenshots/ui/index.html#/map) and minimap | Many compact glyphs | A full-state chart with district labels, zoom, panning, legend, blip filters, current territory, route selection, fast travel and a cropped radar with GPS. Icons use paths in place of font symbols. |
| [HUD](screenshots/ui/index.html#/hud) and alerts | Multiple detached values and text hints | Rounded health and armor instruments, an animated cash delta, ammo and status, a vehicle speed gauge, flashing search stars, witness progress, pursuit state, brief notices and idle dimming. Overhead names share space with waypoint labels. |
| [Equipment](screenshots/ui/index.html#/wheel) and [courier](screenshots/ui/index.html#/switch) | Equipment names and a direct switch | Slow-motion radial menus show the selected item, capacity or storage and both character portraits. A quick V tap still switches. |
| [Shops](screenshots/ui/index.html#/directory) | Lists with immediate transactions | A common catalog, category filters, original item art, costs and ownership tags for outfits, equipment, vehicles, garage parts, property and food. Checkout shows the remaining cash or shortfall. Legacy street actions remain available alongside Browse. |
| [Mission flow](screenshots/ui/index.html#/offer) | Functional text offers and outcomes | Named offers, introduction, start and checkpoint banners, persistent objectives, payouts, ratings, failure reasons and retry controls. Afterlight has separate chapter, crew, territory, street work, postcard, plan and result screens. Territory and hideout progress also appear in the HUD. |
| [Talk](screenshots/ui/index.html#/dialogue) and actions | Text choices and separate hints | Names, portraits, mood indicators, numbered replies and speaker subtitles. Shared key prompts cover talk, loot, interaction, entry and vault. Lift and Rift Taxi have keyboard and pointer controls. |
| [Recovery](screenshots/ui/index.html#/death), [custody](screenshots/ui/index.html#/busted) and [photo mode](screenshots/ui/index.html#/photo) | Plain loss overlays and basic photo panel | Lights out and Taken in show destination, fee, countdown and skip. The camera has labeled time, exposure, depth, focus and filter controls, rendering status and PNG export. |

## Controls

| Input | Action |
| --- | --- |
| Arrows or Tab / Shift + Tab, Enter, Esc | Move focus, select, return or pause. On settings values use Left and Right to adjust. |
| D-pad or left stick, A, B, shoulder buttons, Start | Navigate menus, select, back, step focus, pause. Controller support is for menus. |
| M or Up, J, L, U, N | Phone, Jobs, Afterlight, stores, map |
| A / D in Jobs, wheel or Page Up / Down | Choose a category, browse assignments or change pages |
| WASD or drag on map, scroll or + / −, C, R | Pan, zoom, center, fit the state |
| [ / ] on map, Q, T, E, F | Browse markers, filter, show territory, place pin, fast travel when eligible |
| WASD, mouse, Z, X, Shift | Move or steer, look, walk, run, sprint |
| C, Q, Space | Crouch, cover, jump or vault. Space also brakes while driving. |
| E and [ / ] in the world, F, H, T | Use or cycle actions, enter or exit a vehicle, horn, radio |
| Hold Tab or V, arrows or pointer, release | Select equipment or courier. Esc cancels. |
| P, H in photo mode, drag, wheel, WASD, Q / E | Camera, hide panel, look, zoom, move and change height |
| Enter or Space on a recovery screen | Skip the remaining delay |

The [previous gameplay guide](AFTERLIGHT.md#controls-and-travel) covers swimming, aircraft, travel locations and the rest of the original controls. The map reserves arrows for focus and uses WASD for panning.

## Measured performance

The [full-screen release run](tests/logs/ui/performance.log) used Chrome 144.0.7559.97 on the Apple M5 MacBook Air, a 1710 × 985 CSS viewport at 2× density, default Medium and 100% UI scale. Each row records 7.5 seconds after settling. The [raw intervals](tests/logs/ui/performance.json) include the release script digest. Each state was checked immediately before and after the interval. The game clock pauses in menus.

| Screen | Mean FPS | 95th percentile ms | Longest ms |
| --- | ---: | ---: | ---: |
| Title flyover | 60.00 | 17.6 | 17.8 |
| Free roam | 60.01 | 17.6 | 17.8 |
| Phone home | 60.01 | 17.6 | 17.8 |
| Jobs | 60.00 | 17.6 | 17.7 |
| Full map | 60.00 | 17.6 | 17.8 |
| Pause | 60.00 | 17.6 | 17.8 |
| Graphics settings | 59.99 | 17.6 | 17.8 |
| Shop directory | 60.00 | 17.6 | 17.8 |

No interval exceeded 25 ms in these eight samples. These are browser animation frame measurements subject to display refresh. They cannot establish zero GPU cost or a guaranteed minimum in every encounter.

### Timing variability

An [earlier five-second run](tests/logs/ui/irregular/performance.json) of this same file recorded 60.00 FPS on the phone and 60.01 in Jobs. Free roam averaged 41.07. Map, pause, settings and stores each recorded one interval over 200 ms and averaged 57.43–57.78 FPS. This occurred before a [navigation timeout](tests/logs/ui/irregular/general.log) and [loss of full-screen mode](tests/logs/ui/irregular/road.log) in subsequent tests. The cause of the slow frames was inconclusive.

I kept the display awake for the repeat checks. A [second five-second run](tests/logs/ui/shared/performance.json) reached about 60 FPS throughout. It briefly shared the machine with another browser test, so I reserved a separate uninterrupted run for the main table.

The [four-preset benchmarks](tests/logs/ui/benchmarks.md) include two full-screen driving replays, a separate headless check, nine districts and four stress scenarios. Both full-screen driving runs were within 0.01 FPS of 60 on Medium. Headless Chrome recorded 59.00 FPS on foot and 55.01 driving on Medium. The first Medium district sweep included 59.26 at Coral Acres and 40.50 at Furnace Quay. [Two more visits to the port](tests/logs/ui/fps-ui-port.json) and the adjacent district samples each averaged 60.00. The [glass stress run](tests/logs/ui/regression/stress.log) averaged 59.50 FPS on Medium with 160 broken panes and 576 active shards. Its slowest 60 consecutive frames averaged 56.2 FPS. The variation prevents a blanket 60 FPS guarantee.

## Size, privacy and save

| Check | Measured | Budget |
| --- | ---: | ---: |
| Site including local licenses | 177,658,728 bytes | 300,000,000 |
| First playable state, 126 files | 53,940,175 bytes | 60,000,000 |
| Startup file upper bound | 54,593,584 bytes | 60,000,000 |
| Largest file | 7,457,315 bytes | 20,000,000 |

The [package audit](tests/logs/ui/package.log) checks 237 local files including 222 asset packs. The [startup replay](tests/logs/ui/boot-final.log) reached the title after 3.24 seconds in this run. High-resolution packs continue to load from disk during play. Review media are outside the site.

The game retains `eciv.city.save.1` in localStorage. The 1.5 migration check preserved six completed harbor jobs, cash, bank balance, the garage car, outfit, collectibles, radio and blood preference in version 3. Load and Continue restore persistent progress at Sunwash. They do not resume an unfinished checkpoint. Keep the folder and browser profile consistent because file paths and origins can have separate storage. New game replaces progress only after confirmation and retains preferences.

The release policy permits same-origin assets with external local code and CSS. No outside page requests were seen. The release inspections checked for inline script or style, dynamic code execution, service workers, test recorders and debug globals. The [asset register](ASSETS.md) covers the system fonts, new local artwork and synthesized audio.

## Verification

- [Keyboard and mouse](tests/logs/ui/tour.md) passed in a visible full-screen Chrome window with a disposable save. The [final interaction run](tests/logs/ui/tour-final.log) changed and restored all 13 preferences, exercised all apps, credits, controls, all three save-slot confirmations, both wheels, filters, calls, navigation, delivery and assignment cancellation. The [recording run](tests/logs/ui/tour-film.log) used the browser compositor and stereo game mix.
- [Layout checks](tests/logs/ui/layout.log) passed 1,323 combinations. Chrome ran a native Retina view plus 1280 × 800, 1440 × 900, 1920 × 1080, 2560 × 1440, 3420 × 1970 and 3840 × 2160 viewport overrides at 80%, 100% and 130%. The [geometry record](tests/logs/ui/layout.json) covers 23,852 text draws on 63 staged screens. No out-of-bounds labels or intersecting text candidates remained in those checks. Each of the 21 configurations also used the phone, a Jobs filter, settings and the camera. The photo panel fit without horizontal or vertical overflow.
- [31 component suites](tests/logs/ui/components.log) passed. Coverage includes 525 handset frames, 864 map layouts, 16 UI and mission cases, simulated controller input, transactions, old saves, doors, glass, movement, story and vehicle regressions. Mixed mouse, keyboard and controller tests verify the highlighted Cancel button wins over a previously selected reset action. Dialogue navigation skips unavailable choices. The 20 primary opaque text and background token combinations exceeded 4.5:1 with a minimum of 4.89:1. A second [contrast check](tests/logs/ui/contrast.log) used [pixel samples](tests/logs/ui/contrast.json) under 3,408 labels on 63 screens over black and white backdrops at three UI scales. Reducing the brightness of the wave behind the Bank card number raised its contrast. The final run’s lowest sampled ratio was 5.85:1.
- [Interaction replay](tests/logs/ui/prompt-final.log) checked the labels and outcomes of 38 E presses, including locked doors, stairs, the elevator, benches, vending, call boxes, the wheel, arcade, ATM, homes, stores, trunks and the horn. Additional gameplay checks are in the [regression report](tests/logs/ui/regression.md).
- The [shipped-file replay](tests/logs/ui/release.log) checked that the HUD could be copied and recorded after the logo, phone and pause screens. The original SVG drawing method on local files had blocked recording on later clips. The replay also checked the Maris prompts, camera, equipment display, vehicle, horn, phone, runtime errors, requests and globals.
- The [full-screen campaign replay](tests/logs/ui/regression/story-visible-final.log) returned six original chapter receipts. The [bank chapter](tests/logs/ui/regression/banks.log) completed separately and persisted its cooldown on reload. The [Afterlight replay](tests/logs/ui/regression/saga.log) passed all 15 chapters, 10 hideouts, territory changes and six side activities. Both outcomes of Sixth Window were tested. Scripted routes used staged starting points and checkpoints. Early attempts to finish the original campaign ended in a knockout. The revised test route uses a confirmed garage service and checks its $38 debit.
- The [store replay](tests/logs/ui/regression/life-clean.log) verified purchases at the clothing, food, vehicle, garage, equipment and property stores. The test checked the balance before and after confirmation. The [door walk](tests/logs/ui/regression/doors.log) visited 30 buildings and passed all 60 transitions.
- The [road replays](tests/logs/ui/regression.md#road-replay) completed all 19 routes. The nine routes with traffic covered 23.34 km and those without covered 23.33 km. Each set averaged 60.00 FPS weighted by elapsed time. The independent beach traffic run measured 59.88 FPS on its route counter. A harbor launch timed out, and the first airport run returned 56.53 FPS during a clock jump. The retests passed at 60.00 and 59.99 FPS respectively.
- [Safari 27](tests/logs/ui/regression/safari-clean.log) passed on a temporary loopback origin using a separate synthetic-input observer. The first attempt timed out in a hidden tab. With the test tab selected, the browser rendered through WebGPU, switched couriers, navigated the phone and Jobs filters, exercised camera, map, settings and travel, and saved version 3. The observer reported no WebGL, script or policy errors. The short 1.4-second compatibility samples showed 51.52 FPS at Sunwash, 59.99 at Luma Keys and 59.96 at Cinder Ward. These samples overlapped other testing. The separate WebKit file test also completed a traced photo.
- [Gallery replay](tests/logs/ui/gallery.log) decoded all 129 unique JPEGs and verified the 46-second 1920 × 1106 H.264/AAC walkthrough. It exercised the slider, search, filters, deep links, full-size viewer and ten viewport widths from 320 to 3840.

## Scope and limitations

The Chrome tests send automated keyboard, mouse and wheel input to a real browser. Some routes use a test-only build to stage the player, mission, vehicles, encounters or clock. Safari uses synthetic events. The controller tests supplied standard button and axis data. No physical gamepad was available. Chrome sometimes declined pointer lock on relaunch or after Esc in the automated profile. If the pointer is free, click the game to capture it.

The layout check measures steady-state, axis-aligned text in representative scenes. It cannot guarantee every possible combination of moving characters, background light and timed messages. The contrast checks cover the shared palette and sampled canvas text. Transitions, antialiasing, operating system widgets and every possible background combination fall outside that measurement. Most screens use canvas and do not expose individual items to a screen reader.

[Reproduce the tests](tests/README.md#interface-overhaul) · [Source guide](source/README.md#interface) · [Prior Afterlight report](AFTERLIGHT.md) · [SHA-256 manifest](ASSETS.sha256) covering 791 game and review files
