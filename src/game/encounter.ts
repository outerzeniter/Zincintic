import { SMALL } from './board.ts';
import { circuitById, enemiesFor } from './circuits.ts';
import { classById } from './classes.ts';
import { dailyChange } from './daily.ts';
import type { Day } from './dates.ts';
import type { Fight, Random } from './fight.ts';
import { startFight } from './fight.ts';
import { equipment } from './items.ts';
import { type Reward, rollReward } from './rewards.ts';
import type { Save } from './save.ts';

/** Sets up the fight behind the open door, with today's change applied. */
export function openRoom(save: Save, today: Day, random: Random): Fight | null {
  if (save.door.state !== 'open') return null;
  const circuit = circuitById(save.circuit);
  const change = dailyChange(today);
  const { laps } = save.progress[save.circuit];
  const { class: classId, seed } = save.door;
  const enemies = enemiesFor(circuit, laps, { room: save.room, classId, seed }).map((enemy) => ({
    ...enemy,
    health: Math.round(enemy.health * (change.enemyHealth ?? 1)),
  }));
  const { always, sometimes } = circuit.props;
  const { size, sight } = classById(classId);
  // As crowded as a small room, however big it is.
  const sets = Math.round((size.columns * size.rows) / (SMALL.columns * SMALL.rows));
  const props = Array.from({ length: sets }, () => [
    ...always,
    sometimes[Math.floor(random() * sometimes.length)],
  ]).flat();
  const { deck, perks, maxHealth } = equipment(save.items, save.loadout);
  return startFight(
    {
      deck,
      perks,
      enemies,
      maxHealth: maxHealth + (change.extraHealth ?? 0),
      props,
      slick: circuit.slick,
      size,
      sight,
    },
    random,
  );
}

export function rewardFor(save: Save, today: Day, random: Random): Reward | null {
  if (save.door.state !== 'open') return null;
  const { minutes, eased } = save.door;
  const opened = { circuit: circuitById(save.circuit), room: save.room, minutes, eased };
  return rollReward(opened, dailyChange(today), save, random);
}
