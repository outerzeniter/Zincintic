# Zincintic

A sci-fi study game. Study to charge a locked door, win a short card fight behind it, upgrade your gear, and do it again. See it on its [website](https://outerzeniter.github.io/Zinc/).

App blocking only works on Android, and the timer for your computer only on Windows. There is no iPhone version yet.

## Try it

The game isn't released yet. The Windows timer is under [Releases](https://github.com/outerzeniter/Zincintic/releases). Builds for testing:

- **Android phone:** open the newest green run under **Actions > Android**, download `Zincintic Version X.X`, unzip it and install the APK.
- **Dev Mode:** `Zincintic Dev Version X.X` from the same run is a second app, Zincintic Dev, with its own save and a DEV button that unlocks everything. In a browser: `EXPO_PUBLIC_DEV_MODE=1 npm run web`.
- **Timer on a Windows computer:** `Zincintic Timer Version X.X` from the newest green run under **Actions > Desktop**. If Windows doesn't let the installer run, use the one named "no installer" and open `Zincintic Timer.exe` in it. Type the code it shows into Settings in the game. For development: `npm install` here and in `desktop/`, then `npm start` there.
- **Browser, without app blocking:** `npm install`, then `npm run web`.

## Where things are

```
App.tsx               Fonts, the boot screen, and then the game
src/app/              The save, the running session, and which screen shows
src/features/         One folder for each part of the game, with its screens and everything only they use
  boot/               The Zincintic logo at the start
  study/              The Circuit's map, the timer and breaks
  fight/              The room, its enemies, your cards, and what you win
  gear/ codex/        Your items, and everything there is to find
  missions/           The navigator, bounties, the run log and the school calendar
  blocking/           Which apps are blocked
  settings/           Settings, and the link to the computer
src/ui/               What screens are made of: frames, buttons, sheets, ASCII art, cards, colors
src/art/              Every picture. Start with src/art/README.md
src/sound/            When sounds and music play
src/game/             The rules, with no screens in them
  fight/              Enemies, cards' effects, the grid and turns
  items/              Items, special parts and rewards
  study/              Timer lengths, bounties, tasks and the school calendar
  world/              Circuits, difficulties and codex creatures
  save/               What the game remembers and every action that changes it
src/dev/              Dev Mode
desktop/              The app that shows the timer on a computer, and its installer
modules/focus-blocker/  The Android app blocker
tests/                Sorted like src/
scripts/              Makes the sounds and icons, and the check that runs on an Android emulator
```

### To change something

| What | Where |
| --- | --- |
| The version | `version` in `app.json`, 0.1 higher for every new build |
| Publishing a version | For the Windows timer: **Actions > Release draft > Run workflow** prepares a draft. Publish it under Releases, then set `version` in `src/content/site.ts` of the website. Its words are in `.github/release-notes.md` |
| How long it takes to finish the game | Costs in `src/game/items/materials.ts` and `MERGE_COST` in `items.ts`. `tests/world/completion.test.ts` measures it |
| Daily and weekly missions | The two lists in `src/game/study/bounties.ts` |
| Any picture | `src/art/`, explained in `src/art/README.md` |
| Colors and fonts | `src/ui/theme.ts`, and `src/art/art.ts` for the effects |
| The shape and outline colors of characters in a fight | `BODIES` in `src/features/fight/Battlefield.tsx` |
| What the "?" in a fight says | `src/features/fight/HowToFight.tsx` |
| Health bars | `src/features/fight/HealthBar.tsx` |
| Which animation plays for an attack | `src/features/fight/scenes.ts` |
| An enemy: role, type, health and moves | `src/game/fight/enemyList/`, one file for each Circuit |
| Roles, types and gear of enemies | `roles.ts`, `enemyTypes.ts` and `enemyGear.ts` in `src/game/fight/` |
| How enemies move and what they can reach | `src/game/fight/positions.ts` |
| A Circuit: its map, who is in its rooms, its props and loot | `src/game/world/circuitList/`, one file for each |
| Difficulties: room size, fog, number of enemies | `src/game/world/classes.ts` |
| A boss or mini-boss, and what it does below half health | `src/game/fight/enemyList/bosses.ts` and `miniBosses.ts` |
| Which rooms have a boss | `guard` in `src/game/world/circuitList/` |
| Any sound or music | Replace its file in `assets/sounds/`, or change `scripts/make_sounds.py`. What plays when is in `src/sound/` |
| The logo at the start | `src/art/logo.ts` for its picture, `src/features/boot/` for how it moves |
| App icons | Replace the files in `assets/` and `desktop/resources/`, or change `scripts/make_icons.py` |
| What the phone tells the computer, and the codes | `src/game/study/computerLink.ts` |
| How the box on the computer looks | `themes.ts` for its colors, `box.ts` and `box.css`, all in `desktop/src/` |
| How the installer looks | The words and pictures in `desktop/installer/screens.ts`, its size in `layout.ts`, and what it does in `desktop/resources/installer.nsh` |
| Settings | `src/game/save/settings.ts` and `src/features/settings/` |
| An item, its cards and upgrades | `src/game/items/list/`, explained in its `index.ts` |
| What cards and items can do | `src/game/fight/effects.ts` |
| Effects that last, such as burn, and how they react | `statuses.ts` and `synthesis.ts` in `src/game/fight/` |
| Crates, tanks and special props | `src/game/fight/props.ts`, and `props` in `src/game/world/circuitList/` for where they stand |
| Traps you put down | `src/game/fight/traps.ts`, and their cards in `src/game/items/list/tools.ts` |
| How far weapons get, and what blocks a shot | `src/game/fight/aim.ts`, and `REACH` in `src/game/items/items.ts` |
| The "Are you ready to fight?" screen | `src/features/fight/ReadyScreen.tsx` |
| Shapes of attacks | `src/game/fight/board.ts` |
| Who acts when | `src/game/fight/order.ts` |
| What a session or a bounty pays | `src/game/items/rewards.ts` and `src/game/study/bounties.ts` |
| Upgrade costs and special parts | `src/game/items/materials.ts` |

## Removing Dev Mode

It is never part of the normal app. To delete it for good, remove `src/dev/`, `tests/dev.test.ts`, everything after `versionCode` in `app.config.js`, the `DevMenu` lines in `src/app/Game.tsx`, the `dev` job in `.github/workflows/android.yml` and `check_dev_mode` in `scripts/check_blocking.py`.

## Checks

`npm test` checks the game rules and `npm run typecheck` checks the types. Every push also builds the APK and tries app blocking on an Android emulator. Changes to the desktop app are built and tried on Windows.

The `android/` folder is generated from `app.json`, so don't edit it by hand.
