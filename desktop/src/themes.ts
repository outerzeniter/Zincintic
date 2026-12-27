// The colors of the box, one set for each Circuit. Starter has the colors of the game.

import { TINTS } from '../../src/art/art.ts';
import type { CircuitId } from '../../src/game/world/circuits.ts';
import { colors } from '../../src/ui/shared/theme.ts';

type Theme = { name: string; colors: Partial<typeof colors> };

export const THEMES: Record<CircuitId, Theme> = {
  starter: { name: 'Starter', colors: {} },
  coolant: {
    name: 'Coolant',
    colors: {
      background: '#04090d',
      panel: '#0b1c26',
      line: '#1b6a8c',
      heading: TINTS.cold,
      text: '#dce8ee',
      muted: '#86b4c8',
      accent: '#4fc3ff',
      accentFill: '#0b2533',
    },
  },
  garden: {
    name: 'Garden',
    colors: {
      background: '#040b09',
      panel: '#0b2119',
      line: '#177a5a',
      heading: '#b9f28a',
      text: '#dcebe5',
      muted: '#82cbb1',
      accent: TINTS.heal,
      accentFill: '#0b2a20',
    },
  },
  dark: {
    name: 'Dark',
    colors: {
      background: '#07060d',
      panel: '#171329',
      line: '#5145a8',
      heading: '#c77dff',
      text: '#e2dfee',
      muted: '#a09cc9',
      accent: TINTS.void,
      accentFill: '#1c1838',
    },
  },
};

export const colorsOf = (id: CircuitId) => ({ ...colors, ...THEMES[id].colors });
