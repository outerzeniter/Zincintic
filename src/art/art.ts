// What a picture is, and the colors its characters can have.

/** Burn is red and chill is light blue everywhere: in pictures, in text and in attack effects. */
export const TINTS = {
  hot: '#ff5548',
  cold: '#8fdcff',
  poison: '#d484ff',
  shock: '#ffe34d',
  rust: '#d98a4e',
  void: '#a3a0ff',
  block: '#6aa9ff',
  heal: '#5dffc0',
  power: '#ffa343',
};

export type Tint = keyof typeof TINTS;

/** Which characters get which color, such as { hot: '*' } for red stars. */
export type Tints = Partial<Record<Tint, string>>;

export type Art = {
  /** Played in a loop. All frames need the same size. */
  frames: string[];
  tints?: Tints;
};

/** What a flickering character turns into for a moment. */
const FLICKER: Record<string, string> = {
  '*': '+', '+': '*', '.': '*', ':': '.', '=': '-', '-': '=', '#': '=', '~': '-', o: 'O', O: 'o', '@': 'o',
  '>': '-', ')': '|', z: 'Z', '<': '-', "'": '.',
};

/** Makes three frames out of one picture. The given characters take turns flickering. */
export function flicker(picture: string, characters: string): string[] {
  const change = (turn: number) =>
    picture
      .split('\n')
      .map((line, row) =>
        [...line]
          .map((character, column) =>
            characters.includes(character) && (row + column) % 3 === turn
              ? (FLICKER[character] ?? character)
              : character,
          )
          .join(''),
      )
      .join('\n');
  return [picture, change(0), change(1)];
}

/** Three frames from one picture, where the given characters flicker. */
export const flickering = (picture: string, characters: string, tints: Tints): Art => ({
  frames: flicker(picture, characters),
  tints,
});
