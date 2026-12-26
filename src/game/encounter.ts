import { circuitById, enemiesFor } from './circuits.ts';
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
  const enemies = enemiesFor(circuit, { room: save.room, classId, laps, seed }).map((enemy) => ({
    ...enemy,
    health: Math.round(enemy.health * (change.enemyHealth ?? 1)),
  }));
  const { always, sometimes } = circuit.props;
  const props = [...always, sometimes[Math.floor(random() * sometimes.length)]];
  const { deck, perks, maxHealth } = equipment(save.items, save.loadout);
  return startFight(
    {
      deck,
      perks,
      enemies,
      maxHealth: maxHealth + (change.extraHealth ?? 0),
      props,
      slick: circuit.slick,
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
