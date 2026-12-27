// What props do to whoever stands close to them, such as an amplifier or a coolant vat.

import { distance, type Tile } from './board.ts';
import type { Fight } from './fight.ts';
import { type PlacedProp, type Prop, propById } from './props.ts';
import { addStatuses, type StatusId, type Statuses } from './statuses.ts';

export const isWithinReach = (prop: PlacedProp, tile: Tile) =>
  distance(prop.tile, tile) <= (propById(prop.id).reach ?? 1);

const zonesAt = ({ props }: Fight, tile: Tile): NonNullable<Prop['near']>[] =>
  props.flatMap((prop) => (isWithinReach(prop, tile) ? (propById(prop.id).near ?? []) : []));

/** Everything that counts for someone when they hit or are hit: their own statuses and those of the place. */
export function statusesAt(fight: Fight, { statuses, tile }: { statuses: Statuses; tile: Tile }): Statuses {
  let all = statuses;
  for (const { grants = {}, brittle } of zonesAt(fight, tile)) {
    all = addStatuses(all, grants);
    if (brittle && statuses.chill) all = addStatuses(all, { shock: brittle });
  }
  return all;
}

/** What is left of statuses put on someone who stands there. */
export function changedAt(fight: Fight, tile: Tile, statuses: Statuses): Statuses {
  const changed = { ...statuses };
  for (const { changes = {} } of zonesAt(fight, tile)) {
    for (const [id, times] of Object.entries(changes) as [StatusId, number][]) {
      if (changed[id]) changed[id] = Math.ceil(changed[id] * times);
    }
  }
  return changed;
}

/** A few words for each prop that does something to whoever stands there. */
export const labelsAt = ({ props }: Fight, tile: Tile): string[] => [
  ...new Set(props.flatMap((prop) => (isWithinReach(prop, tile) ? (propById(prop.id).label ?? []) : []))),
];
