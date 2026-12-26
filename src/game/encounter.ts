import { circuitById, enemiesFor } from './circuits.ts';
import { dailyChange } from './daily.ts';
import type { Day } from './dates.ts';
import type { Fight, Random } from './fight.ts';
import { startFight } from './fight.ts';
import { buildDeck, maxHealth } from './items.ts';
import { type Reward, rollReward } from './rewards.ts';
import type { Save } from './save.ts';

/** Sets up the fight behind the open door, with today's change applied. */
export function openRoom(save: Save, today: Day, random: Random): Fight | null {
  if (save.door.state !== 'open') return null;
  const circuit = circuitById(save.circuit);
  const change = dailyChange(today);
  const { laps } = save.progress[save.circuit];
  const enemies = enemiesFor(circuit, save.room, save.door.class, laps).map((enemy) => ({
    ...enemy,
    health: Math.round(enemy.health * (change.enemyHealth ?? 1)),
  }));
  return startFight(
    {
      deck: buildDeck(save.items, save.loadout),
      enemies,
      maxHealth: maxHealth(save.items, save.loadout) + (change.extraHealth ?? 0),
      slick: circuit.slick,
    },
    random,
  );
}

export function rewardFor(save: Save, today: Day, random: Random): Reward | null {
  if (save.door.state !== 'open') return null;
  const circuit = circuitById(save.circuit);
  return rollReward(circuit, save.room, save.door.class, dailyChange(today), save, random);
}
