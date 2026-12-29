# ECIV CITY source

Open [the game](../site/index.html) in a desktop browser. The entire `site` folder travels together. The source directory is optional for play.

The entry point is `main.js`. The game uses plain JavaScript modules and a local copy of Three.js r179. The release is a single classic script so opening the HTML directly from disk works. To rebuild from the `outputs` directory using esbuild 0.28.2, run

```sh
esbuild source/main.js --bundle --format=iife --minify --target=safari16.4,chrome110 --outfile=site/eciv.js
```

The release HTML, stylesheet and prebuilt packs remain in `site`. Keep all software and model license files with any copy. The rebuild needs no API keys or server.

| File | Responsibility |
| --- | --- |
| `main.js` | Launch, local saves, input, camera, weather and game loop |
| `light.js`, `display.js`, `film.js`, `bounce.js`, `post/` | Scene lighting, WebGL2 rasterization, WebGPU display, temporal resolve, SSAO and grading |
| `surface.js`, `library.js` | Shared PBR material atlas, district model streaming, instanced vegetation and furnishings |
| `avatars.js` | Rocketbox mesh packs, expressions, gestures, gaze, clothing and skin shading |
| `camera.js`, `tracer.js`, `still-geometry.js` | Paused photo controls, render snapshot, BVH, ray tracing and PNG export |
| `city.js`, `palms.js`, `signals.js` | Architecture, road grid, coast, surface materials and street fixtures |
| `wheel.js`, `pier.js` | Sunwash observation wheel, pivoted gondolas, animated LEDs, boardwalk, ticket booth and queue |
| `actions.js` | E prompt selection, transactions, poses, wheel journey, elevator selection and Rift Taxi |
| `fabric.js`, `fixtures.js`, `labels.js` | Building and fixture registration, facade pane addressing, placards and street services |
| `space.js`, `shell.js` | Door proximity, loading one floor at a time, travel, room boundaries, glass openings and roof |
| `rooms.js`, `roomArt.js` | Seeded furnishings, templates, five signature layouts, artificial lighting and indoor pedestrian routing |
| `strike.js`, `damage.js`, `auto.js` | Spatial queries, individual vehicle parts, attached decals, bounded shard and debris pools, prop reactions |
| `scans.js`, `mesh.js` | Progressive asset loading, texture upload, mesh decoding and placement |
| `models.js` | Character rigs, vehicle and held meshes, animation, glazing and damage |
| `locomotion.js`, `cycles.js`, `ground.js` | Retargeted CMU tracks, stride blending, foot locks, terrain and stair sampling |
| `contacts.js`, `ragdoll.js`, `cannon-es.js` | Swept human contacts, witness checks, constrained dynamics and recovery |
| `carContact.js`, `doors.js` | Chassis collision response, panel deformation and doorway access paths |
| `combat.js` | Pose-aware impacts, held-item effects, ammunition cadence and timed melee events |
| `world.js`, `play.js` | Population, pursuit, collisions, on-foot movement, driving and actions |
| `traffic.js` | Driver behaviour, lane changes, pedestrian yielding and turns using the signal clock in `atlas.js` |
| `enforce.js` | Two beat cruisers in ordinary traffic. One that sees a red light, speeding or ramming pulls the player over. Stopping pays the fine. Driving off starts a one-star pursuit. Tickets and fines are saved and shown in Missions & stats, and bystanders can post either outcome to Sandwire. |
| `streetlife.js`, `witness-camera.js` | Sidewalk conversations, crowd reactions and bystander photos for Sandwire. Each photo uses one 400 × 225 render from the witness and stays in the local feed. |
| `air.js`, `effects.js` | Ambient and transient effects |
| `audio.js` | Sound design and three synthesized music stations |
| `jobs.js` | Story sequence, races, taxi routes and points of interest |
| `ui.js` | Menus, navigation and HUD |

Run the [regression suites](../tests/README.md) after rebuilding. Test-only hooks live outside the release.

## Extending interactions

In `makeActions(g)`, register a kind once with `register(kind, label, handler, radius)`. The label may be a string or a function of the target. Supply world-space objects through `add({x, z, kind, ...})` for static fixtures. The action index bins them into ten-metre cells. Dynamic vehicles and streamed rooms contribute nearby options through `offer` during refresh. The HUD displays one selected prompt and the number of alternatives.

For a new room template use the floor's supplied dimensions, seed and lighting flag. Model it facing local +Z, where the primary entrance sits. Register furniture bounds with `solid` and local action anchors with `point`. The streaming layer rotates them into world space, unloads the previous room and connects the shared stair and lift controls. Keep the entrance, centre aisle and rear circulation area clear.

The facade shader and collision code use the same UV subdivisions. Only touched apertures and the resident floor need full JavaScript pane objects. Moving panes can supply a parent transform and a removal callback. Release builds contain no QA bindings.

See [asset provenance](../ASSETS.md), [controls, tests and limitations](../RESULTS.md) and the [interactive world gallery](../screenshots/interactive/index.html).

## Final polish

[boom.js](boom.js) trims the shoulder offset and the follow camera from the player outwards, including the result of temporal smoothing. A door transition can change the collision query immediately. [ground.js](ground.js) supplies the contact material used by [audio.js](audio.js). [bounce.js](bounce.js) and [roomArt.js](roomArt.js) share room geometry with the lighting field. [avatars.js](avatars.js) blends the extra portrait maps by distance. The new sprint curve is regenerated by the existing converter using the updated fourth trial. In [main.js](main.js), `prepareDisplay` hides the first render and the two WebKit lighting configurations behind the progress screen.

The developer-only lineups, input routes and camera fixtures live under [tests](../tests/README.md). They are appended to independent temporary bundles or run by an external test client. The production entry imports none of them.


## Window interactions

Use [fabric.js](fabric.js) and [shell.js](shell.js) for facade cells and their shared damage IDs, [rooms.js](rooms.js) for streamed partitions, and [space.js](space.js) plus [openings.js](openings.js) for streaming, landings, camera clearance and routes. [strike.js](strike.js) returns pane and solid contacts for [combat.js](combat.js), [toss.js](toss.js), [auto.js](auto.js) and visibility queries. [cabin.js](cabin.js) handles the seated view and ejection. [damage.js](damage.js) owns the bounded fragment buffers and damage lifetime. See the [test notes](../tests/README.md#windows) and [current report](../RESULTS.md).

## Afterlight

Start from the folder containing `site` and `source`. The esbuild command above still produces the shipped script. `python3 source/tools/first-load.py` is only needed after changing the original texture packs. It derives smaller KTX2 chains for the launch set and writes `mip-list.js`. Launch uses the same texture objects throughout refinement. The original motion and model data remain local.

| Modules | Responsibility |
| --- | --- |
| `atlas.js`, `chart.js` | Terrain bounds, districts, connected road graph, GPS, radar and full map |
| `region.js`, `district-stream.js`, `arteries.js` | Stable building identities, cell recipes, residency, road markings and bridge geometry |
| `quays.js`, `eastbank.js`, `airfield.js`, `farm.js` | District landmarks, homes, cargo, terminals, farms and secondary structures |
| `habitat.js`, `signworks.js`, `verges.js`, `promenade.js`, `civicroom.js` | Canopies, fauna, industrial detailing, street approaches, clinic and station |
| `wildlife.js`, `contacts.js` | Pigeon, gull and rabbit behavior, vehicle collisions and player kill counts |
| `motors.js`, `pilot.js`, `wardrobe.js` | Fleet specifications, aviation, water movement and personal accessories |
| `life.js`, `town.js` | Save migration, two leads, residences, commerce, phones, food stalls and companions |
| `afterlight.js`, `saga.js`, `turf.js`, `clubrooms.js`, `saga-ui.js` | Chapters, cast, short scenes, checkpoint state machine, faction encounters, delivery, events and collectibles |

All review automation and fixtures are in the sibling `tests` folder. The release entry point never imports them. See [the test guide](../tests/README.md) for the replay commands.

## Interface

The interface is a local 2D canvas on top of the live world. The loading screen and photo controls are HTML and use [coast.css](../site/coast.css). The SVG wordmark and Sunwash image must stay beside that stylesheet.

| Module | Responsibility |
| --- | --- |
| [style.js](style.js), [marks.js](marks.js) | Palette, typography, geometry, SVG path cache, portraits, buttons, pointer dispatch and spatial focus order |
| [ui.js](ui.js) | Shared menu stack, open and close transitions, keyboard, controller and scale changes |
| [panels.js](panels.js), [credits.js](credits.js) | Title, pause, controls, progress, confirmations, six settings groups and seven acknowledgment pages |
| [handset.js](handset.js), [handset-art.js](handset-art.js) | App navigation, jobs projection, contact cards, texts and original wallpaper |
| [chart.js](chart.js), [hud.js](hud.js), [dispatch.js](dispatch.js) | Atlas, filters, GPS, gauges, context prompts, projected labels and both wheels |
| [storefront.js](storefront.js), [postcards.js](postcards.js) | Store categories and order review, scenic and item illustrations |
| [saga-ui.js](saga-ui.js), [social.js](social.js) | Afterlight, gang and hideout views, subtitles, conversations and pickup prompts |

### Layout and input

Set out canvas controls in virtual units. The base multiplier is the smaller of viewport width divided by 1300 and height divided by 806. User scale multiplies it by 0.8 through 1.3. The backing store additionally scales to a pixel density of up to 2. Draw through the shared toolkit so mouse hit zones and keyboard focus follow the same coordinates. Pressing Tab cycles all enabled controls, including elements unreachable from a particular direction. Settings and the phone override a few directions for sliders, tabs or the highlighted assignment.

The toolkit uses eight-unit spacing, 12-unit rounded cards, 22-unit outer panels and a 12/14/16/24/38 type scale. Compact badges and hero headlines have their own optical sizes. Mint indicates focus, gold marks rewards and the main action, and coral signals risk. Standard menu entrance takes 210 ms and the phone dismisses over 155 ms. Reduced motion disables those transitions and stops the flyover. New artwork uses system type and local paths.

The original game systems retain ownership of player state. The phone projects job status from crew and saga. The store calls existing purchase operations on confirmation. The local save remains version 3 under `eciv.city.save.1`. Missing preferences are filled on startup. A one-shot flag restarts play after an explicit load or new game and is removed by the next normal save. Confirmations skip the page-exit write when restarting, so an outgoing session cannot overwrite the selected slot.

