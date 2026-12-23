# 🍰 BUZZ OFF CAKE

> **Guard the cakes. Squash the bugs. Save the party!**

BUZZ OFF CAKE (a.k.a. *BUZZ OFF! — Cake Guard*) is a colourful 3D tower-defense / arcade-swatter game that runs entirely in the browser. Adorable (and very nervous) cakes sit on a table while swarms of mosquitoes, ants, wasps, beetles and other pests try to eat them. Swat, spray, zap and trap every last bug before your dessert is devoured!


## 🆕 Latest changes

- **ONE wallet** – the separate "table coins" are gone. Everything (traps, upgrades, repairs, Glass Dome, the Bakery Shop) is paid from the same wallet (`SaveData.bankCash`, shown with the same coin icon on the title screen, in the HUD and in the shop). A new player starts with 100 coins, and if the wallet is low a stage tops it up to a small *safety purse* (so nobody soft-locks; the *Seed Capital* empire upgrade raises it). All numbers live in the `ECONOMY` block of `src/game/config.ts` (`killBudget`, `goldenJackpot`, `clearBonus`, `wavePayout`, `safetyPurse`). Income is ~4-6x lower than before: regular bugs pay very little (a whole stage pays about `120 + 40 × stage` coins in bounties), waves pay a flat stage-scaled amount (Bakery Bank makes it bigger; the old compounding interest is gone), the stage-clear bonus is `50 + 20 × stage`. A full campaign earns roughly 60-65% of what the shop sells.
- **Golden Disco Scarab** – every campaign stage sends it through **at least once** (random wave, random moment, never on the boss wave when avoidable; Endless Frenzy: every second wave). It is a fast flyer that zig-zags, jukes sideways and bolts when you swing near it or hit it. Miss it and it flies away for good. Squash it and it bursts into a gold fountain (rings, confetti, coin shower, party horn) and pays a big jackpot (`goldenJackpot(stage)` ≈ 40% of a whole stage's kill money). Every player weapon can hit it; traps never touch it.
- **Double your coins** – the result screen has an animated, attention-grabbing button that pays the stage's earnings a second time after a rewarded ad. On the plain web build it shows a 3-second DEMO ad; on the Playgama build it uses the real Playgama rewarded ad (the reward is granted only on the `rewarded` state).
- **Trap gauges** – traps now age faster (3.2/s while a wave runs) and tier / shop upgrades add much less durability, so a trap planted once can never last the whole stage; repairing costs 55% of a pro-rated price (cheaper than rebuying).
- **Turbo Fan fixed** – wind now pushes a bug back at 42-60% of its *own* walking speed (plus a sideways nudge). Bugs are slowed down a lot and shoved off course, but they always keep creeping towards the cake instead of hovering pinned in place.
- **No accidental trap menu** – the repair / upgrade / sell pill only opens on a calm tap: never while a bug is near the finger and never in the middle of a swatting spree (1.3 s after your last swing while bugs are alive). The tap radius is smaller too.
- **Release hardening** – removed two dead files (`PowerIcons.tsx`, `powers.ts`) that broke `tsc`; the wallet is persisted every few seconds, on pause and on page hide; airborne coins are never lost when a stage ends; golden-bug waves can no longer end before the scarab has appeared.
- **Playgama package** – `platforms/playgama/` contains a ready-to-upload build (`buzz-off-cake-playgama.zip`) using the latest Playgama Bridge SDK v2 (see `platforms/playgama/README.md`). Rebuild with `node platforms/playgama/build.mjs`.
- **Release hardening** – `npm run build` now type-checks first (`tsc --noEmit && vite build`); the dead Powers files were removed; a global error boundary, a WebGL support check (friendly "your browser can't show 3D" screen) and GPU-context-loss recovery replace the old blank-page failure modes.
- **Endless Frenzy is playable** – unlocked by beating the final stage (30). It has its own card at the bottom of the **LEVELS** screen (shows your best wave), a button on the title screen, and an **ENDLESS FRENZY** button on the stage-30 victory screen.
- **100% self-contained** – fonts (Fredoka, Nunito) are bundled via `@fontsource`, the favicon is inlined, and nothing is fetched from a CDN or third-party server. Added `manifest.webmanifest`, icons, description, Open Graph and Twitter-card tags.
- **Traps wear out fast** – a trap now ages ~2.5 durability/second while a wave is running (on top of the extra wear whenever it works), so a trap planted in stage 1 no longer survives to the end of the stage. Repair it (wrench) or plant a fresh one. Selling pays 75% × the trap's remaining condition.
- **Sticky Glue / Syrup Pit are ground-only** – only walking creatures (ants, beetles, roaches, worms…) get stuck, slowed and damaged. Flyers (mosquitoes, flies, wasps…) buzz over them untouched. Candy Mines are only triggered by walkers too. Stage 1 now brings a few ants (waves 2 & 3) so the glue has something to catch.
- **Wordless hand tutorial** – first-time players are guided only by a pointing hand (no text): PLAY → tap a fly → TRAPS tab → Sticky Glue → two glowing pads on the bugs' path → FIGHT → (stage clear) SHOP → upgrade a weapon → ✕ → home → LEVELS → stage 2. A small ⏩ button on the left edge skips it. Source: `src/components/TutorialGuide.tsx`.

## ✨ Features

- **30 handcrafted stages** – each with its own theme, cakes, table & scenery, bug mix and boss.
- **30 unique bosses** – every boss is a completely different creature with its own 3D model (worm, snail, scorpion, spider, cobra, dragon…), silly accessories **and its own move-set** (see *Boss move-sets* below).
- **Mini-bosses in the waves** – each stage's boss creature also marches in that stage's regular waves as a small, much weaker version.
- **Endless Frenzy** mode – unlocked after beating the final stage (30), with an infinite swarm and rotating bosses. Start it from the title screen, the LEVELS screen or the stage-30 victory screen; your best wave is saved.
- **Weapons are UNLIMITED** – every weapon (Fly Swatter, spray, rackets, …) can be used forever: no charge gauge, no ammo, no refills. Only **traps** wear out: each has *durability* that only wears while it is working on bugs (a Poison Cake / Honey Decoy is its own HP: once eaten it is gone; a Tesla Coil loses energy with every zap; a Candy Mine has a few blasts). Spent traps fall apart and free their pad, and damaged traps can be repaired from the trap pill. Upgrading a trap refills it.
- **15 weapons** – Fly Swatter, NOPE-X Spray, Zap Racket, La Chancla, Golden Swatter, then (stages 11-29, every other stage) Frost Blaster, Cherry Bomb, Laser Lane, Shrink Ray, Bug Sniper, Thunder Wand, Party Horn, Chrono Clock, Rolling Pin and Royal Scepter.
- **16 traps + 1 gadget** – Sticky Glue, Turbo Fan, UV Bug Lamp, Citronella Coil, Honey Decoy, Mini-Vac, then (stages 12-30, every other stage) Poison Cake, Tesla Coil, Syrup Pit, Flambé Burner, Toxic Fogger, Sugar Vortex, Candy Mine, Frosting Fountain, Laser Turret and Phoenix Candle – plus the Glass Dome.
- **Two separate tool tabs** – the bottom dock has a **WEAPONS** tab and a **TRAPS** tab; only the selected category is shown. The Glass Dome (an instant ability, not a trap) sits on its own button next to the belt. Traps are *only* things you can plant on a + pad.
- **Nothing lasts forever** – every placed trap shows a durability gauge, ages while a wave runs (plus extra wear whenever it works), pulses red and shouts **NEEDS REPAIR!** below 25%, and falls apart at 0 (lure traps pop, mines are spent after a few blasts). Repair one trap from its pill or all of them with **FIX ALL** in the Traps tab. Dock badges show how many of each trap are placed and the weakest gauge.
- **Cinematic gear reveal** – clearing a stage plays a short cinematic (charge-up, flash, shockwaves, confetti, letter-by-letter name, rarity ribbon, stat bars and a how-to tip) before the result screen.
- **20 hand-drawn gear icons** matching the original sticker style, and every new tool has a distinct job: Syrup Pit = +50% damage debuff, Flambé = periodic FLARE, Fogger = % max-HP boss killer, Sugar Vortex = SUPERNOVA collapse, Poison Cake = contagious poison, and so on. Later gear hits much harder.
- **A new weapon or trap after EVERY stage** – clearing each of the 30 stages adds one more, more special tool to the bottom tool belt (scrollable with touch, mouse wheel or arrows). The old Powers system has been removed.
- **Party clock & stale cakes** – every stage has a time limit (shown next to the wave counter); when it runs out the cakes are lost. Cakes also slowly go stale while a wave is running (twice as fast in the final 20% of the clock), so stages and Endless Frenzy can never drag on forever. Finishing early pays a speed bonus.
- **Bakery shop & Empire upgrades** – spend your wallet on permanent upgrades (same coins you use for traps).
- **Combos & Sugar Rush fever**, golden bonus bugs, star ratings (1-3 ★ per stage). Stars are based on the *pooled* health of all cakes (sum of HP = 100%): **3★ needs over 95%**, 2★ from 60%. **The moment any single cake is eaten, the game stops and you lose the stage.**
- Expressive cakes whose faces react to the danger around them 😰
- Touch-friendly controls, procedural audio and auto-saving progress (localStorage).

## 👑 Boss move-sets

Bosses are no longer "a big bug with more HP". Each one has a signature kit (`src/game/bossKits.ts`), telegraphs its attacks, forces you to change strategy, and can be beaten with the tools of its own stage. At 50% HP every boss **enrages** (faster, shorter pauses).

| Move | What it does | How to answer it |
| ---- | ------------ | ---------------- |
| Charge | Red lane, then smashes through traps toward the cake | Glue/stun it; afterwards it is **exhausted** (+50% damage) |
| Slam | Red circle – wears and jams nearby traps | Stay out / strike during recovery |
| Leap | Lands on a marked spot next to a cake | Dizzy after landing (+50% damage) |
| Gust | Wind shoves every weapon hit sideways | Aim against the wind (cursor ring shows the real hit point) |
| Screech | Weapons go silent for a few seconds | Let traps and the Glass Dome carry the fight |
| Web | Webs a cake (drains it) | **Tap the web** to cut it free (or shoot the web ball) |
| Snatch | Yanks a trap off its pad and flings it elsewhere | Keep a free pad nearby – flung traps are dazed |
| Cloud | Ink / dust / flash cloud jams traps inside | **Tap the cloud** to blow it away |
| Spit / Lob | Bolts at the cakes / bombs at your traps | **Tap them** in mid-air |
| Summon / Rally | Calls a squad / hastes every bug | Clear the squad, use area tools |
| Shield | Boss gets a shell that soaks damage | Crack it → boss is stunned and exposed |
| Burrow | Goes underground (untargetable) and pops up under the cakes | Hit it when it surfaces dizzy |
| Blink | Teleports next to a cake (marker first) | Watch the marker |

Heavy stuns (e.g. La Chancla) **interrupt** a boss while it is winding up a move.

## 🗺️ Stages

| #  | Stage | Cakes | Boss (unique creature) |
| -- | ----- | ----- | ---------------------- |
| 1 | Sunny Kitchen | Strawberry Shortcake | Big Wiggle (earthworm) |
| 2 | Park Picnic | Twin Cupcakes | General Shellshock (snail) |
| 3 | Paris Bakery | Glazed Donuts | Baron von Silver (silverfish) |
| 4 | Backyard BBQ | Grandma's Berry Pie | Claw Daddy (scorpion) |
| 5 | Birthday Bash | Trio Party Cakes | Captain Crawly (centipede) |
| 6 | Beach Boardwalk | Tropical Sundaes | King Clawdio (crab) |
| 7 | Cozy Campfire | Giant S'mores Cake | Sir Glowbutt (firefly) |
| 8 | Matcha Café | Matcha Roll & Mochi Trio | Sensei Mantis (praying mantis) |
| 9 | Sunset Rooftop | Tiramisu & Cheesecake | Duke Cicada (cicada) |
| 10 | Royal Wedding | Grand Cake & Macarons | Empress Ladybella (ladybug) |
| 11 | Frosty Chalet ❄️ | Yule Log & Gingerbread House | Santa Claws (earwig) |
| 12 | Haunted Pumpkin Patch 🎃 | Candy Apples & Pumpkin Pie | Madame Hexweb (black widow) |
| 13 | Carnival Midway 🎪 | Cotton Candy & Popcorn Stand | The Great Fleagini (circus flea) |
| 14 | Moonbase Sweets 🚀 | Galaxy Mirror Cake | Commander Zero-G (alien) |
| 15 | Candy Kingdom 🍭 | Rainbow Cake & Sugar Castle | King Gummillion (gummy caterpillar) |
| 16 | Ice Cream Parlor 🍦 | Ice Cream Cake & Milkshakes | Duke Rollo (pillbug) |
| 17 | Pirate's Treasure Cove 🏴‍☠️ | Treasure Chest Cake & Skull Cupcakes | Captain Krakenbug (octopus) |
| 18 | Jungle Brunch 🌴 | Pineapple Cake & Fruit Tarts | Admiral Skimmer (dragonfly) |
| 19 | Desert Oasis 🏜️ | Pyramid Cake & Baklava | Pharaoh Sssnake (cobra) |
| 20 | Medieval Banquet 🏰 | Honey Cake & Royal Trifle | Sir Squeaks-a-Lot (rat knight) |
| 21 | Harvest Farm 🍂 | Harvest Cake & Acorn Muffins | Farmer Toadsworth (toad) |
| 22 | Coral Reef Café 🐠 | Pearl Cake & Jelly Dome | Admiral Jellybelly (jellyfish) |
| 23 | Neon Arcade 🕹️ | Pixel Cake & Soda Floats | Player Two (pixel invader) |
| 24 | Volcano Forge 🌋 | Volcano Cake & Lava Cakes | Lord Embertail (lava salamander) |
| 25 | Cloud Palace ☁️ | Angel Cake & Cloud Puffs | Nimbus the Cloud Wyrm (dragon) |
| 26 | Fairy Mushroom Grove 🍄 | Mushroom Cake & Fairy Cupcake | Sir Hornsby (rhinoceros beetle) |
| 27 | Toy Workshop 🧸 | Building-Block Cake & Teddy Cakes | Cogsworth Prime (wind-up robot) |
| 28 | Lantern Night Market 🏮 | Mooncake Tower & Lantern Puddings | Madame Moonwing (bat) |
| 29 | Crystal Cave 💎 | Geode Cake & Gem Tarts | Duke Digsby (mole) |
| 30 | Golden Honeycomb Hive 🐝 | Hive Cake & Honey Pots | Queen Buzzabelle (queen bee) |

## 🎮 How to play

- **Tap / click** a bug to swat it with the selected weapon. Hold to sweep with the spray.
- Pick a **trap** from the bottom bar, then tap a glowing **+ pad** to place it. Tap a placed trap to upgrade or sell it.
- Keep your cakes' **freshness** high – lose all of them and it's game over.
- Chain kills for **combos** and trigger **Sugar Rush** for double rewards.
- Earn **stars** and **Bakery Cash**, then visit the **Shop** for permanent upgrades.

### Keyboard shortcuts

| Key                 | Action                                  |
| ------------------- | --------------------------------------- |
| `1` – `9`           | Select weapon (first nine)              |
| `Q W E R T Y`       | Select trap (Glue, Fan, UV Lamp, Coil, Decoy, Vac) |

## 🧰 Tech stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite 7](https://vitejs.dev/) (single-file production build via `vite-plugin-singlefile`)
- [Three.js](https://threejs.org/) for the 3D scene
- [Tailwind CSS 4](https://tailwindcss.com/) for UI styling
- [lucide-react](https://lucide.dev/) icons
- [@fontsource](https://fontsource.org/) Fredoka & Nunito (self-hosted, inlined into the build)

## 🚀 Getting started

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Type-check + build for production (outputs dist/index.html)
npm run build

# 4. Preview the production build
npm run preview
```

## 🔊 Audio

- Every sound is a real audio file in `public/audio/`, loaded locally through relative paths. Nothing is synthesised in code.
- To swap a sound, replace its file and keep the name (`sfx/<name>.ogg` **and** `sfx-mp3/<name>.mp3`). Volume, pitch variation and rate limits live in the `SFX` table in `src/game/audio.ts`.
- `sfx-mp3/` is only downloaded by browsers that cannot play OGG (iPhones before iOS 18.4).
- Music files are gapless loops with 0.1 s of extra audio on both ends. When you replace one, update its `len` in the `MUSIC` table.
- Sources and licences: [`public/audio/CREDITS.md`](public/audio/CREDITS.md).

## 📁 Project structure

```
├── index.html
├── public/                   # favicon, PWA icons, manifest, social-share image
│   └── audio/                # Sound effects & music files (sfx/, sfx-mp3/, music/, CREDITS.md)
├── src/
│   ├── main.tsx              # React entry (WebGL check + ErrorBoundary)
│   ├── fonts.css             # Self-hosted @font-face rules
│   ├── App.tsx               # HUD, input & screen flow
│   ├── index.css             # Tailwind + sticker-style UI
│   ├── components/
│   │   ├── Overlays.tsx      # Title, level select, shop, pause & result screens
│   │   ├── ErrorScreens.tsx  # ErrorBoundary + "no WebGL" / crash screens
│   │   └── ToolIcons.tsx     # SVG icons & brand logo
│   ├── game/
│   │   ├── config.ts         # Weapons, traps, bugs, bosses, levels & waves
│   │   ├── types.ts          # Shared TypeScript types
│   │   ├── engine.ts         # Game loop, spawning, combat & rendering
│   │   ├── meshes.ts         # Procedural 3D models (cakes, bugs, traps, scenery)
│   │   ├── creatureKit.ts    # Helpers for the signature creature models
│   │   ├── creaturesA.ts     # Unique boss/mini creatures, stages 1-13
│   │   ├── creaturesB.ts     # Unique boss/mini creatures, stages 14-25
│   │   ├── treatsExtra.ts    # Cakes for stages 16-25
│   │   ├── envExtra.ts       # Scenery for stages 16-25
│   │   ├── texturesExtra.ts  # Table & floor textures, stages 16-25
│   │   ├── gear.ts           # Weapons & traps unlocked on stages 11-30 (+ unlock table)
│   │   ├── gearMeshes.ts     # 3D models for the 20 new weapons & traps
│   │   ├── creaturesC.ts     # Unique boss/mini creatures, stages 26-30
│   │   ├── treatsNew.ts / envNew.ts / texturesNew.ts  # Cakes, scenery & textures, stages 26-30
│   │   ├── textures.ts       # Canvas-generated textures & cake faces
│   │   ├── audio.ts          # Audio-file player (effects, music, mute, autoplay)
│   │   └── platform.ts       # Save/load & platform hooks
│   └── utils/cn.ts
```

## ➕ Adding a new stage

Stages are fully data-driven:

1. Add any new `ThemeId` / `TreatKind` (and boss accessory) to `src/game/types.ts`.
2. Create the treat model in `buildTreatVisual` and the scenery in `buildEnvironment` (`src/game/meshes.ts`).
3. Add a table / floor texture for the theme in `src/game/textures.ts`.
4. Build a NEW creature model in `creaturesA/B.ts`, add its mini stats to `BUGS` (via `miniDef`), a boss to `BOSSES` (same `baseKind`) and the stage to `LEVELS` in `src/game/config.ts`. The mini automatically joins that stage's waves.

The level-select screen, star counter, "Next stage" flow and Endless unlock (after the last stage) all adapt to `LEVELS.length` automatically.

## 🌐 Publishing notes

- `dist/index.html` contains all code, styles and fonts. The files next to it matter too, so upload the **whole** `dist/` folder: `audio/` holds every sound effect and music track, and `manifest.webmanifest`, the icons and `og-image.png` enable PWA install and a proper favicon.
- Once you know the final domain, make the `og:image` / `twitter:image` URLs in `index.html` absolute (e.g. `https://your-domain/og-image.png`) and add an `og:url` – social networks require absolute image URLs.

## 💾 Save data

Progress is stored in `localStorage` (Playgama build: Bridge storage) under the key `buzz_off_cake_guard_save_v1`. Saves from the older 10- and 15-stage versions are migrated automatically.

## 📜 License

Personal project by [@mohammadqeshm](https://github.com/mohammadqeshm). All rights reserved unless stated otherwise.
