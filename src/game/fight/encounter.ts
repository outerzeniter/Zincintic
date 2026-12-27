import { equipment } from '../items/items.ts';
import { type Reward, rollReward } from '../items/rewards.ts';
import type { Save } from '../save/save.ts';
import type { Day } from '../study/dates.ts';
import { bossFor, circuitById, enemiesFor, helpersFor } from '../world/circuits.ts';
import { classById } from '../world/classes.ts';
import { dailyChange } from '../world/daily.ts';
import { SMALL } from './board.ts';
import type { Enemy } from './enemies.ts';
import type { Fight, Random } from './fight.ts';
import { startFight } from './fight.ts';

/** Sets up the fight behind the open door, with today's change applied. */
export function openRoom(save: Save, today: Day, random: Random): Fight | null {
  if (save.door.state !== 'open') return null;
  const circuit = circuitById(save.circuit);
  const change = dailyChange(today);
  const { laps } = save.progress[save.circuit];
  const { class: classId, seed } = save.door;
  const visit = { room: save.room, classId, seed };
  const changed = (enemy: Enemy) => ({ ...enemy, health: Math.round(enemy.health * (change.enemyHealth ?? 1)) });
  const boss = bossFor(circuit, laps, visit);
  const { always, sometimes, special } = circuit.props;
  const { size, sight } = classById(classId);
  // As crowded as a small room, however big it is.
  const sets = Math.round((size.columns * size.rows) / (SMALL.columns * SMALL.rows));
  const firstSpecial = Math.floor(random() * special.length);
  const props = Array.from({ length: sets }, (_, index) => [
    ...special[(firstSpecial + index) % special.length],
    ...always,
    sometimes[Math.floor(random() * sometimes.length)],
  ]).flat();
  const { deck, perks, maxHealth } = equipment(save.items, save.loadout);
  return startFight(
    {
      deck,
      perks,
      enemies: enemiesFor(circuit, laps, visit).map(changed),
      boss: boss && changed(boss),
      helpers: helpersFor(circuit, laps, visit).map(changed),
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
