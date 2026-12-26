// Every enemy is plain data, like the items. A room's enemies are listed in ROOM_ENEMIES.

export type Move = { name: string; damage?: number; block?: number };

export type Enemy = {
  id: string;
  name: string;
  health: number;
  /** Moves are used in order, then repeat, and the next one is always shown to the player. */
  moves: Move[];
  /** Parts dropped when the fight is won. */
  parts: number;
};

export const SENTRY: Enemy = {
  id: 'sentry',
  name: 'Sentry',
  health: 46,
  moves: [
    { name: 'Shock', damage: 8 },
    { name: 'Shield up', damage: 5, block: 5 },
    { name: 'Overload', damage: 17 },
  ],
  parts: 8,
};

export const SPARK_BUG: Enemy = {
  id: 'spark-bug',
  name: 'Spark Bug',
  health: 16,
  moves: [{ name: 'Zap', damage: 4 }],
  parts: 2,
};

/** Every room has the same enemies until the Starter Circuit is built. */
export const ROOM_ENEMIES: Enemy[] = [SENTRY, SPARK_BUG];
