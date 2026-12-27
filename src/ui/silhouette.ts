/** Characters that only fill the bottom or the top of their cell. */
const LOW = '_.,';
const HIGH = '\'"`^';

/**
 * An SVG path that fills the shape of a text picture: its characters, and every gap that has a
 * character on all four sides. `width` and `height` are the size of one character.
 */
export function silhouette(lines: string[], width: number, height: number): string {
  const isDrawn = (row: number, column: number) => (lines[row]?.[column] ?? ' ') !== ' ';
  const columns = Math.max(0, ...lines.map((line) => line.length));
  const inColumn = Array.from({ length: columns }, (_, column) => {
    const rows = lines.flatMap((_line, row) => (isDrawn(row, column) ? [row] : []));
    return { first: rows[0] ?? Infinity, last: rows.at(-1) ?? -1 };
  });
  const isSolid = (row: number, column: number) => {
    if (isDrawn(row, column)) return true;
    const line = lines[row];
    if (!line || column < 0 || column >= columns) return false;
    const inRow = line.search(/\S/) < column && column < line.trimEnd().length && line.trim() !== '';
    return inRow && inColumn[column].first < row && row < inColumn[column].last;
  };

  const boxes: string[] = [];
  lines.forEach((line, row) => {
    // Neighbors with the same top and bottom are drawn as one box.
    let from = 0;
    let shape = '';
    for (let column = 0; column <= columns; column++) {
      let next = '';
      if (isSolid(row, column)) {
        const character = line[column] ?? ' ';
        const isLow = LOW.includes(character) && !isSolid(row - 1, column);
        const isHigh = HIGH.includes(character) && !isSolid(row + 1, column);
        next = isLow ? '0.7 1' : isHigh ? '0 0.45' : '0 1';
      }
      if (next === shape) continue;
      if (shape) {
        const [top, bottom] = shape.split(' ').map((part) => (row + Number(part)) * height);
        boxes.push(`M${at(from * width)} ${at(top)}H${at(column * width)}V${at(bottom)}H${at(from * width)}Z`);
      }
      from = column;
      shape = next;
    }
  });
  return boxes.join('');
}

const at = (position: number) => position.toFixed(1);
