# Zincintic

A sci-fi study game. Study to charge a locked door, win a short card fight behind it, upgrade your gear, and do it again. The full design is on the [planning site](https://outerzeniter.github.io/Zinc/).

This is a test version. The enemies, creatures and rooms are ASCII art, there is no sound yet, and app blocking only works on Android.

## Try it

- **Android phone:** open the newest green run under **Actions > Android**, download `zincintic-apk`, unzip it and install the APK.
- **Dev Mode:** `zincintic-dev-apk` from the same run is a second app, Zincintic Dev, with its own save and a DEV button that unlocks everything. In a browser: `EXPO_PUBLIC_DEV_MODE=1 npm run web`.
- **Browser, without app blocking:** `npm install`, then `npm run web`.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/art/` | The ASCII art for enemies, items, special parts, creatures, rooms, props, you and attack effects, and the small effect icons. Each file starts with how to edit it. Colors are in `art.ts`. |
| `src/game/itemList.ts` | Every item, its cards, its own effect and what upgrades add. Add new items here. |
| `src/game/effects.ts` | What cards and items can do, and the moments that set off an item's own effect. |
| `src/game/rewards.ts` | What a session is worth, and what a cleared room holds. |
| `src/game/bounties.ts` | Daily and weekly bounties and what each tier pays. |
| `src/game/materials.ts` | Special parts such as wire and coolant, how often they turn up and what upgrades cost. |
| `src/game/statuses.ts` | Effects that last, such as burn, poison, shock and chill. |
| `src/game/synthesis.ts` | What happens when two statuses meet on the same body. |
| `src/game/enemies.ts` | Every enemy, its type and its moves. |
| `src/game/types.ts` | Enemy types, such as Thermal and Volt. |
| `src/game/props.ts` | Crates, batteries, tanks and other things that stand in a room, and what they do. |
| `src/game/board.ts`, `src/game/positions.ts` | The grid you fight on: its size, the shapes of attacks, stepping and cover. |
| `src/game/order.ts` | Who acts when, and what delay and rush do to it. |
| `src/game/classes.ts` | The four difficulties: how big their rooms are, how many enemies join and how far you see in the fog. |
| `src/game/enemyGear.ts` | Extra gear that enemies can carry. |
| `src/game/circuits.ts` | The four Circuits, their rooms and which enemies wait in them. |
| `src/game/calendar.ts` | Reads due dates from a Brightspace calendar link. |
| `src/game/creatures.ts` | The creatures to scan for the codex. |
| `src/game/fight.ts` | Fight rules. |
| `src/game/save.ts` | Everything the game remembers, and every action that changes it. |
| `src/screens/` | One file for each screen. |
| `src/ui/scenes.ts` | Which effect plays for each attack. |
| `src/ui/coloredText.tsx` | Which words are colored in descriptions. |
| `src/ui/HealthBar.tsx` | The look of every health bar. |
| `modules/focus-blocker/` | The Android app blocker. |

## Removing Dev Mode

It is never part of the normal app. To delete it for good, remove `src/dev/`, `app.config.js`, `tests/dev.test.ts`, the `DevMenu` lines in `App.tsx`, the `dev` job in `.github/workflows/android.yml` and `check_dev_mode` in `scripts/check_blocking.py`.

## Checks

`npm test` checks the game rules and `npm run typecheck` checks the types. Every push also builds the APK and tries app blocking on an Android emulator.

The `android/` folder is generated from `app.json`, so don't edit it by hand.
