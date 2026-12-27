# Zincintic

A sci-fi study game. Study to charge a locked door, win a short card fight behind it, upgrade your gear, and do it again. The full design is on the [planning site](https://outerzeniter.github.io/Zinc/).

This is a test version. App blocking only works on Android, and the timer for your computer only on Windows.

## Try it

- **Android phone:** open the newest green run under **Actions > Android**, download `Zincintic Version X.X`, unzip it and install the APK.
- **Dev Mode:** `Zincintic Dev Version X.X` from the same run is a second app, Zincintic Dev, with its own save and a DEV button that unlocks everything. In a browser: `EXPO_PUBLIC_DEV_MODE=1 npm run web`.
- **Timer on a Windows computer:** `Zincintic Timer Version X.X` from the newest green run under **Actions > Desktop**. If Windows doesn't let the installer run, use the one named "no installer" and open `Zincintic Timer.exe` in it. Type the code it shows into Settings in the game. For development: `npm install` here and in `desktop/`, then `npm start` there.
- **Browser, without app blocking:** `npm install`, then `npm run web`.

## Where things are

```
App.tsx               Which screen shows, and what they share
src/art/              Every picture. Start with src/art/README.md
src/game/             The rules, with no screens in them
  fight/              Enemies, cards' effects, the grid and turns
  items/              Items, special parts and rewards
  study/              Timer lengths, bounties, tasks and the school calendar
  world/              Circuits, difficulties and codex creatures
  save/               What the game remembers and every action that changes it
src/screens/          One file for each screen
src/ui/               What screens are made of
  fight/ items/ study/  Parts for one kind of screen
  shared/             Frames, buttons, sheets, ASCII art and colors
src/hooks/            The save, the calendar and the blocker's permissions
src/dev/              Dev Mode
desktop/              The app that shows the timer on a computer
modules/focus-blocker/  The Android app blocker
tests/                Sorted like src/
scripts/              The check that runs on an Android emulator
```

### To change something

| What | Where |
| --- | --- |
| The version | `version` in `app.json`, 0.1 higher for every new build |
| How long it takes to finish the game | Costs in `src/game/items/materials.ts` and `MERGE_COST` in `items.ts`. `tests/world/completion.test.ts` measures it |
| Daily and weekly missions | The two lists in `src/game/study/bounties.ts` |
| Any picture | `src/art/`, explained in `src/art/README.md` |
| Colors and fonts | `src/ui/shared/theme.ts`, and `src/art/art.ts` for the effects |
| The shape and outline colors of characters in a fight | `BODIES` in `src/ui/fight/Battlefield.tsx` |
| What the "?" in a fight says | `src/ui/fight/HowToFight.tsx` |
| Health bars | `src/ui/fight/HealthBar.tsx` |
| Which animation plays for an attack | `src/ui/fight/scenes.ts` |
| An enemy: role, type, health and moves | `src/game/fight/enemyList/`, one file for each Circuit |
| Roles, types and gear of enemies | `roles.ts`, `enemyTypes.ts` and `enemyGear.ts` in `src/game/fight/` |
| How enemies move and what they can reach | `src/game/fight/positions.ts` |
| Who is in a room | `src/game/world/circuits.ts` |
| Difficulties: room size, fog, number of enemies | `src/game/world/classes.ts` |
| A boss or mini-boss, and what it does below half health | `src/game/fight/enemyList/bosses.ts` and `miniBosses.ts` |
| Which rooms have a boss | `guard` in `src/game/world/circuits.ts` |
| Any sound | Replace its file in `assets/sounds/`, or change `scripts/make_sounds.py`. What plays when is in `src/sound/` |
| What the phone tells the computer, and the codes | `src/game/study/computerLink.ts` |
| How the box on the computer looks | `themes.ts` for its colors, `box.ts` and `box.css`, all in `desktop/src/` |
| Settings | `src/game/save/settings.ts` and `src/ui/settings/` |
| An item, its cards and upgrades | `src/game/items/list/`, explained in its `index.ts` |
| What cards and items can do | `src/game/fight/effects.ts` |
| Effects that last, such as burn, and how they react | `statuses.ts` and `synthesis.ts` in `src/game/fight/` |
| Crates, tanks and special props | `src/game/fight/props.ts`, and `props` in `src/game/world/circuits.ts` for where they stand |
| Traps you put down | `src/game/fight/traps.ts`, and their cards in `src/game/items/list/tools.ts` |
| Shapes of attacks | `src/game/fight/board.ts` |
| Who acts when | `src/game/fight/order.ts` |
| What a session or a bounty pays | `src/game/items/rewards.ts` and `src/game/study/bounties.ts` |
| Upgrade costs and special parts | `src/game/items/materials.ts` |

## Removing Dev Mode

It is never part of the normal app. To delete it for good, remove `src/dev/`, `app.config.js`, `tests/dev.test.ts`, the `DevMenu` lines in `App.tsx`, the `dev` job in `.github/workflows/android.yml` and `check_dev_mode` in `scripts/check_blocking.py`.

## Checks

`npm test` checks the game rules and `npm run typecheck` checks the types. Every push also builds the APK and tries app blocking on an Android emulator. Changes to the desktop app are built and tried on Windows.

The `android/` folder is generated from `app.json`, so don't edit it by hand.
