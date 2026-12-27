import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { type Tint, TINTS } from '../../art/art.ts';
import type { EffectId } from '../../game/fight/effects.ts';

/** The color of each effect a card or item can have. */
export const EFFECT_TINTS: Partial<Record<EffectId, Tint>> = {
  burn: 'hot',
  chill: 'cold',
  poison: 'poison',
  shock: 'shock',
  rust: 'rust',
  weaken: 'void',
  block: 'block',
  keep: 'block',
  heal: 'heal',
  cleanse: 'heal',
  power: 'power',
  thorns: 'power',
  delay: 'void',
  rush: 'power',
  charge: 'shock',
};

/** Words that are colored in rules and descriptions. A word also matches longer ones that start with it. */
const WORDS: Record<Tint, string[]> = {
  hot: ['burn', 'hot', 'heat', 'fire', 'flame', 'thermal', 'overheat', 'melt'],
  cold: ['cold', 'chill', 'cryo', 'freez', 'frozen', 'frost', 'ice', 'coolant'],
  poison: ['poison', 'toxi', 'corrosion', 'sludge', 'infect'],
  shock: ['shock', 'volt', 'superconduct', 'live current'],
  rust: ['rust', 'thermite', 'acid'],
  void: ['weaken', 'void', 'delay'],
  block: ['block', 'shield', 'armor plating'],
  heal: ['heal', 'cleanse'],
  power: ['power', 'thorns'],
};

const TINT_OF_WORD = new Map(
  (Object.entries(WORDS) as [Tint, string[]][]).flatMap(([tint, words]) =>
    words.map((word) => [word, tint] as const),
  ),
);

const PATTERN = new RegExp(`\\b((?:${[...TINT_OF_WORD.keys()].join('|')})[a-z]*)`, 'gi');

function tintOfWord(word: string): Tint | undefined {
  const lower = word.toLowerCase();
  // "healthy" and "health" start like "heal" but have nothing to do with it.
  if (lower.startsWith('health')) return undefined;
  for (const [start, tint] of TINT_OF_WORD) if (lower.startsWith(start)) return tint;
  return undefined;
}

/** The text with words such as "burn" and "chill" in their colors. For game text, not what players type. */
export function coloredText(text: string): ReactNode {
  return text.split(PATTERN).map((part, index) => {
    const tint = tintOfWord(part);
    return tint && index % 2 === 1 ? (
      <Text key={index} style={{ color: TINTS[tint] }}>
        {part}
      </Text>
    ) : (
      part
    );
  });
}
