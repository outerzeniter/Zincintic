// Plays sounds. A sound that can't play is never worth stopping the game for, so problems are only logged.

import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { AppState } from 'react-native';

import type { Volume } from '../game/save/settings.ts';
import { type LoopName, LOOPS, type SoundName, SOUNDS } from './sounds';

const LEVELS: Record<Volume, number> = { off: 0, low: 0.3, medium: 0.6, high: 1 };

const volumes: { sounds: Volume; music: Volume } = { sounds: 'medium', music: 'medium' };
const players = new Map<SoundName, AudioPlayer>();
let loop: { name: LoopName; player: AudioPlayer } | null = null;
let wanted: LoopName | null = null;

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

/** Changes what plays in the background, or stops it. */
export function playLoop(name: LoopName | null) {
  wanted = name;
  updateLoop();
}

function updateLoop() {
  const name = volumes.music === 'off' ? null : wanted;
  safely(() => {
    if (loop && loop.name !== name) {
      loop.player.pause();
      loop.player.remove();
      loop = null;
    }
    if (!name) return;
    loop ??= { name, player: createAudioPlayer(LOOPS[name]) };
    loop.player.loop = true;
    // Quieter than everything else, so it stays in the background.
    loop.player.volume = LEVELS[volumes.music] * 0.6;
    loop.player.play();
  });
}
