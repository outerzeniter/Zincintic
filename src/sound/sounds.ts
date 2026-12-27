// Every sound in the game. To use your own, replace its file in assets/sounds and keep the name.
// The ones there now are made by scripts/make_sounds.py.

import type { EffectName } from '../art/effects.ts';
import type { CircuitId } from '../game/world/circuits.ts';

const EFFECT_SOUNDS: Record<EffectName, number> = {
  slash: require('../../assets/sounds/slash.wav'),
  smash: require('../../assets/sounds/smash.wav'),
  bolt: require('../../assets/sounds/bolt.wav'),
  fire: require('../../assets/sounds/fire.wav'),
  frost: require('../../assets/sounds/frost.wav'),
  toxin: require('../../assets/sounds/toxin.wav'),
  spark: require('../../assets/sounds/spark.wav'),
  void: require('../../assets/sounds/void.wav'),
  shield: require('../../assets/sounds/shield.wav'),
  heal: require('../../assets/sounds/heal.wav'),
  boost: require('../../assets/sounds/boost.wav'),
  shell: require('../../assets/sounds/shell.wav'),
};

export const SOUNDS = {
  ...EFFECT_SOUNDS,
  /** The main button of a screen. */
  confirm: require('../../assets/sounds/confirm.wav') as number,
  tap: require('../../assets/sounds/tap.wav') as number,
  soft: require('../../assets/sounds/soft.wav') as number,
  toggle: require('../../assets/sounds/toggle.wav') as number,
  tab: require('../../assets/sounds/tab.wav') as number,
  open: require('../../assets/sounds/open.wav') as number,
  close: require('../../assets/sounds/close.wav') as number,
  step: require('../../assets/sounds/step.wav') as number,
  /** Right after the logo. */
  boot: require('../../assets/sounds/boot.wav') as number,
  /** Seven seconds, from the end of the timer until the fight. */
  ready: require('../../assets/sounds/ready.wav') as number,
  bossArrives: require('../../assets/sounds/boss.wav') as number,
  win: require('../../assets/sounds/win.wav') as number,
  lose: require('../../assets/sounds/lose.wav') as number,
  charged: require('../../assets/sounds/charged.wav') as number,
  upgrade: require('../../assets/sounds/upgrade.wav') as number,
};

export type SoundName = keyof typeof SOUNDS;

/** What plays softly in the background, over and over. */
export const LOOPS: Record<CircuitId | 'boss' | 'menu' | 'workshop' | 'rest', number> = {
  starter: require('../../assets/sounds/loop-starter.wav'),
  coolant: require('../../assets/sounds/loop-coolant.wav'),
  garden: require('../../assets/sounds/loop-garden.wav'),
  dark: require('../../assets/sounds/loop-dark.wav'),
  boss: require('../../assets/sounds/loop-boss.wav'),
  /** Circuit and Missions. */
  menu: require('../../assets/sounds/music-menu.wav'),
  /** Gear and Codex. */
  workshop: require('../../assets/sounds/music-workshop.wav'),
  /** After a fight. */
  rest: require('../../assets/sounds/music-rest.wav'),
};

export type LoopName = keyof typeof LOOPS;
