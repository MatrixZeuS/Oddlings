# ODDLINGS — The First Awakening

*A tiny beginning. An extraordinary world.*

A story-driven, browser-based 3D creature adventure. One mysterious egg hatches, your first Oddling explores the
Whispering Meadow, finds a second egg, builds a home, gathers wild materials, uncovers the secret of inheritance and
finally raises a brand-new generation — every important discovery revealed through the same signature hatching sequence.

Runs fully locally: no backend, no accounts, no paid APIs.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
npm test           # genetics, save-data and world-layout tests (vitest)
```

## Controls

| | Desktop | Touch |
|---|---|---|
| Move | `W A S D` / arrow keys (`Shift` to scamper), or click the ground | Virtual joystick, or tap the ground |
| Camera | Drag to orbit, scroll to zoom, `Q` to turn | Drag to orbit, pinch to zoom |
| Interact | `E` / `Space` / click the prompt | Tap the prompt button |
| Close / pause | `Esc` | ✕ buttons |
| Rotate habitat item | `R` | Rotate button |

## The story (all playable)

| Chapter | What happens |
|---|---|
| Prologue — The First Awakening | Cinematic glide to the first nest, full 3D hatch, name your first Oddling |
| 1 — A Second Spark | Explore the meadow → pond → fallen tree → glowing trail → hidden nest → second hatch, companion follows |
| 2 — A Place to Belong | Claim the abandoned nest, gather sweetberries, feed at the Berry Bowl, play, decorate, rest together |
| 3 — The Wild Discoveries | Brambles wither; collect Moonpetal, Wildseed, Crystal Shards (+ optional Sunstone, Cloud Bloom); hatch the Crystal Egg |
| 4 — The Old Nest | Vines part; examine three ancient clues, touch the Heartstone → Breeding Lab unlocks |
| 5 — A New Generation | Pick two mature parents + materials, craft an offspring egg, hatch it at the Heart Nest, family card |
| 6 — Beyond the Meadow | **Sealed** (shown as "coming soon"); free play continues: care, collect, breed new generations |

Features stay hidden until the story unlocks them (Habitat after Ch2, Lab after Ch4).

## Architecture

```
src/
  app/            App router (HashRouter) + Title / Game screens
  components/     React UI: hud, navigation, panels, dialogs, eggs (reveal card), collection (grid, detail,
                  family tree), story (objective, journal, banners), lab, habitat, settings
  game/
    core/         GameState (store + save shape), Runtime (per-frame mutable state), GameManager (main update,
                  new/continue/import), autosave
    world/        WorldManager (walkable zones, gates, terrain height), CameraController, MovementController
                  (keyboard / pointer / joystick), InteractionSystem (prompts + handlers)
    creatures/    CreatureFactory, CreatureBehavior (needs+personality state machine), CreatureNeeds,
                  CreatureRelationships, CreatureManager (naming, care, growth)
    eggs/         EggFactory, EggManager, HatchingEvents (timeline), EggHatchingController (audio/captions)
    story/        StoryManager (event-driven objectives), ObjectiveManager, StoryEvents (chapter effects),
                  StoryPresenter (dialog/banner queue), JournalManager
    genetics/     GeneticTraits, InheritanceEngine, MutationEngine, BreedingManager
    inventory/    MaterialManager (collectibles + respawn)
    habitat/      HabitatManager, HabitatBuilder (placement)
  three/
    models/       CreatureModel (procedural creature built only from its genome), EggModel (Voronoi-fractured
                  shell, crack ribbons, burst physics), props
    scenes/       GameCanvas, Terrain, Vegetation (instanced + wind shader), Landmarks, layers, CameraRig
    materials/    Canvas-generated coat / shell / emote textures
    lighting/     Sun, hemisphere light, sky dome
    particles/    Pollen, fireflies, glowing trail, guide beacon
  services/       saveService (versioned localStorage, import/export, validation), audioService (Web Audio
                  synth: ambience, music, SFX), eventService (typed event bus)
  data/           chapters, eggDefinitions, materials, creatureTypes/Traits, personalities, worldAreas, habitatItems
  types/  utils/  tests/
```

Design rules that the code follows:

* **Story ≠ rendering.** Story progress is driven by typed events (`reach`, `interact`, `hatched`, `named`,
  `collected`, `care`, …). Adding a chapter = adding data to `data/chapters`.
* **Appearance = genome.** Every creature mesh is built from its saved `Genome`; offspring genomes are rolled
  once with a seed when the egg is crafted, so a reload never changes the result.
* **One hatching system.** First egg, story eggs, wild eggs and offspring eggs all use `HatchingEvents` +
  `EggModel`; only the egg appearance, glow and creature differ. Previously-seen sequences can be skipped,
  the reveal never is.
* **Reload-safe hatching.** The creature id is reserved when the egg is created and the creature record is written
  when hatching starts. Reloading mid-animation resumes at the naming card — no loss, no duplicates.
* **Per-frame data never touches React.** Positions/animation live in `Runtime`; the store updates in batches.

Physics: shell fragments and creature collisions use small custom integrators (gravity/bounce, circle obstacles,
walkable zones). `@react-three/rapier` wasn't needed for this scope; it can be added later for heavier physical
interactions.

## Save data

Versioned (`SAVE_VERSION`) in `localStorage` (`oddlings.save`). Autosaves after hatching, naming, collecting
materials, objectives, crafting, habitat changes, every 30 s and when the tab is hidden. Settings → Export / Import
(validated) and Reset progress (with confirmation).

## Tests

`npm test` covers: authored egg trait pools, deterministic inheritance, both-parent mixing, guaranteed material
influences, family rules, growth stages, save validation/migration, unique objective ids, and that every egg,
collectible and interactable is reachable once its chapter opens.

## Assets & credits

Creatures, eggs and most of the world are procedural (built in code from each Oddling's genome). The
`Game Assets/` source pack is kept out of git; only the pieces the game uses are copied into `public/models/`:

| Used for | Source | License |
|---|---|---|
| Ruined columns, obelisk and stone ring at the Forgotten Nest, wooden bridge, stumps, logs, hanging moss, tall rocks, pines, lily pads (`public/models/nature/`, recoloured in code) | Kenney Nature Kit | CC0 |
| Floating islands on the horizon (`public/models/sky/`, meshopt-compressed) | Shuriken Studio sky-island kits | Free to use inside games; don't redistribute the model files on their own |
| Art direction for the v2 creature model (big head, cream face mask, glossy dark eyes, stubby dark-pawed legs, feathery tails) and the watercolour egg shells | `Oddlings … Character Sheet.glb` concept sheets | Project's own concept art (not shipped) |

Still unused and reserved for later chapters: candy / fire / frost / jungle-village island kits (new biomes for Ch6+) and the
rest of the Nature Kit.

## Painterly world (graphics settings)

The world is rendered as a hand-painted fantasy film. All modules live in `src/three/painterly/`:

| Module | What it does |
|---|---|
| `celShading.ts` | Global soft two-band cel shading (patches three's lambert/physical light chunks) + softened shadow edges |
| `timeOfDay.ts` | Morning / Noon / Afternoon / Golden hour / Sunset keys; "Passing" mode drifts slowly through the day |
| `PainterlySky.tsx`, `backdropPainter.ts` | Gradient sky dome with sun glow, faceted sun-lit mountains, three hazy foothill ranks, soft cumulus |
| `strokes.ts` | Brush-stroke texture on terrain (follows slope, fades with distance) + drifting cloud shadows |
| `ink.ts`, `PaintFrame.ts` | Object-ID ink outlines (creatures, eggs, landmarks) and a depth-aware Kuwahara paint filter that skips the sky and keeps faces crisp |
| `quality.ts` | Low / Medium / High / Auto presets |

Vegetation uses rounded crown normals, tip-gradient grass and flower drifts; water uses banded colour with fresnel sky and foam.

**Presets** (Settings → Graphics): *High* — Kuwahara r3, ink, AO, bloom, DoF in cinematics, 2048 shadows, full foliage.
*Medium* — Kuwahara r2, ink, bloom, 1024 shadows, 70% foliage. *Low* — no post-processing or shadows, 40% foliage
(cel shading, painted sky and brush terrain stay on). Press **P** to toggle the painted finish; time of day is in Settings.

**Note on Painted Valley:** its source (patch.gg/blendi/painted-valley) could not be downloaded from the build environment
(HTTP 403), so no code from it is included. The techniques it describes — Kuwahara paint filter, line-ID ink, cel bands,
layered painted backdrops, stylised water — were reimplemented here from scratch for three.js 0.187 / R3F 9.
