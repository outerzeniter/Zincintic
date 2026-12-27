import { useCallback, useEffect, useRef, useState } from 'react';

import type { Tile } from '../../game/fight/board.ts';
import type { Move } from '../../game/fight/enemies.ts';
import { type Fight, playCard, shoot } from '../../game/fight/fight.ts';
import type { PlacedProp } from '../../game/fight/props.ts';
import { playTurn } from '../../game/fight/turns.ts';
import { playSound } from '../../sound/player';
import { useReducedMotion } from '../../ui/useReducedMotion';
import { type Scene, sceneOfCard, sceneOfMove, sceneOfPulse, sceneOfShot, sceneOfTrap, sceneSounds } from './scenes';

/** How long one effect plays, and how many frames it has. */
export const SCENE_MS = 520;
export const SCENE_FRAMES = 4;
/** How long the room stays on screen once a fight is over, so you can see how it ended. */
const ENDING_MS = 1800;

/** More at once would only be noise. */
const MOST_SOUNDS = 2;

type Shown = {
  fight: Fight;
  /** The scene playing now. The number changes with each one, so the same scene can play twice. */
  playing: { scene: Scene; id: number; move?: Move } | null;
};

type Step = { fight: Fight; scene: Scene; move?: Move };

/** Runs a fight and plays its attacks one after another. */
export function useBattle(newFight: () => Fight) {
  const reducedMotion = useReducedMotion();
  const [{ fight, playing }, setShown] = useState<Shown>(() => ({ fight: newFight(), playing: null }));
  const [enemiesMoving, setEnemiesMoving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const nextId = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { arrivedOn, result } = fight;
  useEffect(() => {
    if (arrivedOn !== null) playSound('bossArrives');
  }, [arrivedOn]);
  useEffect(() => {
    if (result !== 'fighting') playSound(result === 'won' ? 'win' : 'lose');
  }, [result]);

  const set = useCallback((next: Fight) => {
    clearTimeout(timer.current);
    setEnemiesMoving(false);
    setShown({ fight: next, playing: null });
  }, []);

  const [over, setOver] = useState(false);
  const ending = result !== 'fighting' && !playing;
  useEffect(() => {
    if (!ending) return setOver(false);
    const wait = setTimeout(setOver, ENDING_MS, true);
    return () => clearTimeout(wait);
  }, [ending]);

  /** Shows each step in turn, then leaves the fight as it is at the end. */
  const play = (steps: Step[], end: Fight) => {
    clearTimeout(timer.current);
    const [step, ...later] = steps;
    if (!step || reducedMotion) {
      if (step) steps.flatMap(({ scene }) => sceneSounds(scene)).slice(0, MOST_SOUNDS).forEach(playSound);
      return set(end);
    }
    sceneSounds(step.scene).forEach(playSound);
    setShown({ fight: step.fight, playing: { scene: step.scene, id: nextId.current++, move: step.move } });
    timer.current = setTimeout(play, SCENE_MS, later, end);
  };

  return {
    fight,
    playing,
    /** Nothing can be played while the enemies take their turn. */
    enemiesMoving,
    /** The fight is over, and you had a moment to see how it ended. */
    over: over && ending,
    set,
    /** A trap card also needs the tile it goes on. */
    playCard(index: number, tile?: Tile) {
      const after = playCard(fight, index, Math.random, tile);
      if (tile && after !== fight) playSound('tap');
      if (after !== fight) play([{ fight: after, scene: sceneOfCard(fight.hand[index], fight, after) }], after);
    },
    shoot(prop: PlacedProp) {
      const after = shoot(fight, prop, Math.random);
      if (after !== fight) play([{ fight: after, scene: sceneOfShot(prop, fight, after) }], after);
    },
    endTurn() {
      const turn = playTurn(fight, Math.random);
      let before = fight;
      const steps: Step[] = [];
      for (const step of turn.steps) {
        const scene =
          'enemy' in step ? sceneOfMove(step, before) : 'trap' in step ? sceneOfTrap(step, before) : sceneOfPulse(step, before);
        before = step.fight;
        const move = 'enemy' in step ? step.move : undefined;
        if (move || scene.hits.length > 0) steps.push({ fight: step.fight, scene, move });
      }
      setEnemiesMoving(true);
      play(steps, turn.fight);
    },
  };
}
