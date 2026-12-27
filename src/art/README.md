# Changing the art

Every picture is text between backticks. Edit the text and the game shows it.

- **Frames** play in a loop. Keep every frame of a picture the same size.
- **`tints`** says which characters get a color, such as `{ hot: '*' }` for red stars. The colors are in `art.ts`.
- **`flickering(picture, characters, tints)`** makes three frames from one picture. The characters you list flicker.
- Keep `String.raw` in front, so backslashes work, and don't use backticks or `${` in the art.
- Any size works: the game shrinks wide art until it fits. Ordinary keyboard characters line up on every phone. Other symbols may not.

| File | Pictures | Good size |
| --- | --- | --- |
| `enemies/` | Enemies, one file for each Circuit. The name is the enemy's id from `src/game/fight/enemyList/`. | 14 to 22 wide, 8 to 12 tall |
| `enemies/bosses.ts` | Bosses and mini-bosses. An enhanced enemy has no picture of its own: it is the plain one with a crown and plates. | up to 28 wide, 12 tall |
| `items/` | Items, by id. `weapons/` has a file for each class, and there are `armor.ts`, `tools.ts` and `evolved.ts`. The picture of a whole class is in `classes.ts`. An item without a picture uses the one of its class. One picture is enough: the characters under `glow` or `tints` flicker by themselves. | 15 wide, 7 tall |
| `props.ts` | Things that stand in a room, by the ids in `src/game/fight/props.ts`. `worn` shows once something took a hit. `glow` colors its outline and the floor it reaches. | 12 wide, 6 tall |
| `traps.ts` | Traps you put down, by the id of their item. `glow` colors the floor they reach. | 12 wide, 5 tall |
| `player.ts` | You, seen from behind. | 13 wide, 9 tall |
| `rooms.ts` | Room backgrounds, five for each Circuit. | 48 wide |
| `creatures.ts` | Creatures in the codex, by the ids in `src/game/world/creatures.ts`. | 16 wide, 7 tall |
| `materials.ts` | Special parts, by the ids in `src/game/items/materials.ts`. | 9 wide, 4 tall |
| `effects.ts` | Attack animations. Each plays once. Pick when one plays in `src/features/fight/scenes.ts`. | 20 wide, 8 tall |
| `effectIcons.ts` | The small icon of each effect, on a grid of 9 by 9 dots. A `#` is filled in. | 9 by 9 |
| `circuitIcons.ts` | The sign of each Circuit, with its color. | 13 by 13 |
| `logo.ts` | The Zincintic logo at the start: its letters and the door above them. | 61 wide, 5 tall |
