// Plays sounds. A sound that can't play is never worth stopping the game for, so problems are only logged.

import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { AppState } from 'react-native';

import type { Volume } from '../game/save/settings.ts';
import { type LoopName, LOOPS, type SoundName, SOUNDS } from './sounds';

const LEVELS: Record<Volume, number> = { off: 0, low: 0.3, medium: 0.6, high: 1 };

const volumes: { sounds: Volume; music: Volume } = { sounds: 'medium', music: 'medium' };
const players = new Map<SoundName, AudioPlayer>();
/** What plays in the background: one sound, and for a moment also the one it takes over from. */
type Loop = { name: LoopName; player: AudioPlayer; level: number };
let loops: Loop[] = [];
let wanted: LoopName | null = null;
let fading: ReturnType<typeof setInterval> | undefined;

const FADE_MS = 1200;
const FADE_STEP_MS = 60;
/** Quieter than everything else, so it stays in the background. */
const LOOP_LEVEL = 0.6;

function safely(play: () => void) {
  try {
    play();
  } catch (error) {
    console.log('Could not play a sound', error);
  }
}

/** Your own music keeps playing, and a phone on silent stays silent. */
export function setUpSound() {
  // Android and iOS stop the sound while the game is in the background.
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') updateLoop();
  });
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(
    (error) => console.log('Could not set up sound', error),
  );
  return () => subscription.remove();
}

export function setVolumes(sounds: Volume, music: Volume) {
  Object.assign(volumes, { sounds, music });
  updateLoop();
}

export function playSound(name: SoundName) {
  if (volumes.sounds === 'off') return;
  safely(() => {
    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(SOUNDS[name]);
      players.set(name, player);
    } else {
      player.seekTo(0).catch(() => undefined);
    }
    player.volume = LEVELS[volumes.sounds];
    player.play();
  });
}

/** Changes what plays in the background, or stops it. One sound melts into the next. */
export function playLoop(name: LoopName | null) {
  wanted = name;
  updateLoop();
}

function updateLoop() {
  const name = volumes.music === 'off' ? null : wanted;
  safely(() => {
    if (name && !loops.some((loop) => loop.name === name)) {
      const player = createAudioPlayer(LOOPS[name]);
      player.loop = true;
      player.volume = 0;
      loops.push({ name, player, level: 0 });
    }
    // Also starts what the phone stopped while the game was in the background.
    for (const loop of loops) if (!loop.player.playing) loop.player.play();
  });
  clearInterval(fading);
  fading = setInterval(() => fade(name), FADE_STEP_MS);
}

function fade(name: LoopName | null) {
  safely(() => {
    const step = FADE_STEP_MS / FADE_MS;
    for (const loop of loops) {
      loop.level = Math.max(0, Math.min(1, loop.level + (loop.name === name ? step : -step)));
      loop.player.volume = loop.level * LEVELS[volumes.music] * LOOP_LEVEL;
    }
    for (const { player } of loops.filter(({ level }) => level === 0)) {
      player.pause();
      player.remove();
    }
    loops = loops.filter(({ level }) => level > 0);
  });
  if (loops.every((loop) => loop.name === name && loop.level === 1)) clearInterval(fading);
}
