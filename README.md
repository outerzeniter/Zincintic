# Zincintic

A sci-fi study game. Study to charge a locked door, win a short card fight behind it, upgrade your gear, and do it again. The full design is on the [planning site](https://outerzeniter.github.io/Zinc/).

This is a test version. The enemies, creatures and rooms are ASCII art, there is no sound yet, and app blocking only works on Android.

## Try it

- **Android phone:** open the newest green run under **Actions > Android**, download `zincintic-apk`, unzip it and install the APK.
- **Browser, without app blocking:** `npm install`, then `npm run web`.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/art/` | The ASCII art for enemies, creatures and rooms. Each file starts with how to edit it. |
| `src/game/items.ts` | Every item and the cards it gives you. Add new items here. |
| `src/game/enemies.ts` | Every enemy and its moves. |
| `src/game/circuits.ts` | The four Circuits, their rooms and which enemies wait in them. |
| `src/game/creatures.ts` | The creatures to scan for the codex. |
| `src/game/fight.ts` | Fight rules. |
| `src/game/save.ts` | Everything the game remembers, and every action that changes it. |
| `src/screens/` | One file for each screen. |
| `src/ui/HealthBar.tsx` | The look of every health bar. |
| `modules/focus-blocker/` | The Android app blocker. |

## Checks

`npm test` checks the game rules and `npm run typecheck` checks the types. Every push also builds the APK and tries app blocking on an Android emulator.

The `android/` folder is generated from `app.json`, so don't edit it by hand.
