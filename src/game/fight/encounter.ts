import { equipment, weaponReach } from '../items/items.ts';
import { type Reward, rollReward } from '../items/rewards.ts';
import type { Save } from '../save/save.ts';
import type { Day } from '../study/dates.ts';
import { type Circuit, circuitById } from '../world/circuits.ts';
import { classById } from '../world/classes.ts';
import { dailyChange } from '../world/daily.ts';
import { bossFor, enemiesFor, helpersFor } from '../world/guards.ts';
import type { Enemy } from './enemies.ts';
import { type Fight, type Random, startFight } from './fight.ts';
import type { PropId } from './props.ts';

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
  const { size, sight, props: most, drops } = classById(classId);
  const props = pickProps(circuit.props, most, random);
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
      mostDrops: drops,
      reach: weaponReach(save.loadout),
    },
    random,
  );
}

/** Special props first, then the usual ones, until the room has as many as it can hold. */
function pickProps({ always, sometimes, special }: Circuit['props'], most: number, random: Random): PropId[] {
  const props: PropId[] = [];
  const first = Math.floor(random() * special.length);
  for (let round = 0; props.length < most; round++) {
    const groups = [
      special[(first + round) % special.length],
      ...always.map((id) => [id]),
      [sometimes[Math.floor(random() * sometimes.length)]],
    ];
    // Props that belong together, such as two gates, only come together.
    for (const group of groups) if (props.length + group.length <= most) props.push(...group);
  }
  return props;
}

export function rewardFor(save: Save, today: Day, random: Random): Reward | null {
  if (save.door.state !== 'open') return null;
  const { minutes, eased } = save.door;
  const opened = { circuit: circuitById(save.circuit), room: save.room, minutes, eased };
  return rollReward(opened, dailyChange(today), save, random);
}
