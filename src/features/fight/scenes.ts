// Turns what happened in a fight into something to look at: who moved, and which effect plays over
// whom. The effects themselves are drawn in src/art/effects.ts.

import type { EffectName } from '../../art/effects.ts';
import { aimOf, canHit } from '../../game/fight/aim.ts';
import { distance } from '../../game/fight/board.ts';
import type { EffectId } from '../../game/fight/effects.ts';
import { isAimed, type Move } from '../../game/fight/enemies.ts';
import { type EnemyType, typeById } from '../../game/fight/enemyTypes.ts';
import type { Fight } from '../../game/fight/fight.ts';
import { type PlacedProp, propById } from '../../game/fight/props.ts';
import type { EnemyStep, PropStep, TrapStep } from '../../game/fight/turns.ts';
import { type Card, ITEMS } from '../../game/items/items.ts';

/** The player, or the index of an enemy. */
export type Body = 'you' | number;

export type Hit = {
  on: Body;
  effect: EffectName;
  /** Health gained, or lost when it is below 0. */
  change: number;
};

export type Scene = {
  /** Who moves. Nobody does when a prop acts. */
  actor?: Body;
  hits: Hit[];
  /** Plays over the tiles an attack was aimed at, whether it hit anyone or not. */
  ground?: EffectName;
};

const BY_EFFECT: Partial<Record<EffectId, EffectName>> = {
  burn: 'fire',
  chill: 'frost',
  poison: 'toxin',
  rust: 'toxin',
  shock: 'spark',
  weaken: 'void',
  block: 'shield',
  keep: 'shield',
  heal: 'heal',
  cleanse: 'heal',
};

const BY_WEAPON: Record<string, EffectName> = {
  Hammers: 'smash',
  Flails: 'smash',
  Gauntlets: 'smash',
  Bows: 'bolt',
  Blasters: 'bolt',
  Drones: 'bolt',
  Staffs: 'bolt',
};

const BY_TYPE: Record<EnemyType, EffectName> = {
  machine: 'smash',
  thermal: 'fire',
  cryo: 'frost',
  toxic: 'toxin',
  volt: 'spark',
  void: 'void',
  artillery: 'smash',
};

const ON_ENEMIES: EffectId[] = ['damage', 'burn', 'chill', 'poison', 'rust', 'shock', 'weaken'];

/** What it sounds like: each effect once, and at most two of them. */
export const sceneSounds = ({ hits, ground }: Scene): EffectName[] =>
  [...new Set([...(ground ? [ground] : []), ...hits.map(({ effect }) => effect)])].slice(0, 2);

export function sceneOfCard(card: Card, before: Fight, after: Fight): Scene {
  // A trap only does something to enemies later.
  const aimed = card.trap ? [] : card.effects.filter(({ type }) => ON_ENEMIES.includes(type));
  const own = card.effects.filter(({ type }) => !ON_ENEMIES.includes(type));
  const weapon = card.item ? BY_WEAPON[ITEMS[card.item].itemClass] : undefined;
  const attack = aimed.map(({ type }) => BY_EFFECT[type]).find(Boolean) ?? weapon ?? 'slash';
  const target = aimOf(before, card);
  const hits: Hit[] = [];
  before.opponents.forEach(({ health }, index) => {
    if (health === 0) return;
    const change = after.opponents[index].health - health;
    const reached = canHit(before, card.reach, before.opponents[index]) && aimed.some(({ all }) => all || index === target);
    // Item effects can also reach enemies that the card wasn't aimed at.
    if (reached || change !== 0) hits.push({ on: index, effect: attack, change });
  });
  const change = after.health - before.health;
  if (own.length > 0) {
    hits.push({ on: 'you', effect: own.map(({ type }) => BY_EFFECT[type]).find(Boolean) ?? 'boost', change });
  } else if (change !== 0) {
    hits.push({ on: 'you', effect: change > 0 ? 'heal' : 'slash', change });
  }
  return { actor: 'you', hits };
}

export function sceneOfMove({ enemy, move, fight }: EnemyStep, before: Fight): Scene {
  const { type } = before.opponents[enemy].enemy;
  const lost = fight.health - before.health;
  const own = fight.opponents[enemy].health - before.opponents[enemy].health;
  const hits: Hit[] = [];
  if ((isAimed(move) && !move.misses) || lost !== 0) {
    hits.push({ on: 'you', effect: attackEffect(move, type), change: lost });
  }
  const effect = ownEffect(move);
  if (effect || own !== 0) hits.push({ on: enemy, effect: effect ?? (own < 0 ? 'slash' : 'heal'), change: own });
  // A move can also help its team, or blow up a prop next to them.
  const others = move.helps
    ? teamHits(move.helps, enemy, before, fight)
    : blastHits(before, fight, 'fire').filter(({ on }) => on !== 'you' && on !== enemy);
  const ground = typeById(type).indirect && isAimed(move) ? 'shell' : undefined;
  return { actor: enemy, hits: [...hits, ...others], ground };
}

export function sceneOfShot({ id }: PlacedProp, before: Fight, after: Fight): Scene {
  const [status] = Object.keys(propById(id).blast?.statuses ?? {}) as EffectId[];
  return { actor: 'you', hits: blastHits(before, after, BY_EFFECT[status] ?? 'fire') };
}

/** What a prop did to everyone close to it after the enemies acted. */
export function sceneOfPulse({ prop, fight }: PropStep, before: Fight): Scene {
  const { heal, statuses = {} } = propById(prop.id).pulse ?? {};
  const [status] = Object.keys(statuses) as EffectId[];
  return { hits: blastHits(before, fight, heal ? 'heal' : (BY_EFFECT[status] ?? 'void')) };
}

export function sceneOfTrap({ trap, fight }: TrapStep, before: Fight): Scene {
  const effect = trap.effects.map(({ type }) => BY_EFFECT[type]).find(Boolean) ?? 'fire';
  const hits = fight.opponents.flatMap(({ health }, on): Hit[] => {
    const was = before.opponents[on];
    // Someone a boss called in, or the boss itself, wasn't there yet.
    if (!was || was.health === 0 || distance(was.tile, trap.tile) > trap.reach) return [];
    return [{ on, effect, change: health - was.health }];
  });
  return { hits };
}

function teamHits(helps: NonNullable<Move['helps']>, from: number, before: Fight, after: Fight): Hit[] {
  const effect = helps.heal ? 'heal' : helps.block ? 'shield' : 'boost';
  return before.opponents.flatMap(({ health }, on) =>
    on === from || health === 0 ? [] : [{ on, effect, change: after.opponents[on].health - health }],
  );
}

/** Everyone whose health changed. */
function blastHits(before: Fight, after: Fight, effect: EffectName): Hit[] {
  const changes: [Body, number][] = [
    ['you', after.health - before.health],
    ...before.opponents.map(({ health }, index): [Body, number] => [index, after.opponents[index].health - health]),
  ];
  return changes.filter(([, change]) => change !== 0).map(([on, change]) => ({ on, effect, change }));
}

function attackEffect({ inflicts = {} }: Move, type: EnemyType): EffectName {
  const [first] = Object.keys(inflicts) as EffectId[];
  return (first && BY_EFFECT[first]) ?? BY_TYPE[type];
}

function ownEffect(move: Move): EffectName | undefined {
  if (move.name === 'Frozen') return 'frost';
  if (move.heal) return 'heal';
  if (move.block) return 'shield';
  return move.gains ? 'boost' : undefined;
}
