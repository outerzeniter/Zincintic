type Point = [x: number, y: number];

/** How far inside the box the outline sits, so its jags and glitches aren't cut off. */
const INSET = 5;
/** Size of the two cut corners, top left and bottom right. */
const CORNER = 12;

/**
 * An SVG path around a box, with small square steps knocked into its edges.
 * `jag` is the furthest a step can stick out, up to INSET pixels.
 */
export function jaggedOutline(width: number, height: number, jag: number, random: () => number) {
  const right = width - INSET;
  const bottom = height - INSET;
  const corners: Point[] = [
    [INSET + CORNER, INSET],
    [right, INSET],
    [right, bottom - CORNER],
    [right - CORNER, bottom],
    [INSET, bottom],
    [INSET, INSET + CORNER],
  ];

  const points = corners.flatMap((from, index) => {
    const to = corners[(index + 1) % corners.length];
    return [from, ...steps(from, to, Math.min(jag, INSET), random)];
  });
  return `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
}

function steps([x1, y1]: Point, [x2, y2]: Point, jag: number, random: () => number): Point[] {
  const straight = x1 === x2 || y1 === y2;
  if (!straight) return [];

  const length = Math.abs(x2 - x1) + Math.abs(y2 - y1);
  const along: Point = [(x2 - x1) / length, (y2 - y1) / length];
  const outward: Point = [along[1], -along[0]];
  const at = (distance: number, offset: number): Point => [
    x1 + along[0] * distance + outward[0] * offset,
    y1 + along[1] * distance + outward[1] * offset,
  ];

  const points: Point[] = [];
  let position = 6 + random() * 30;
  while (true) {
    const end = position + 4 + random() * 18;
    if (end > length - 4) return points;
    const offset = (random() < 0.5 ? -1 : 1) * (0.4 + 0.6 * random()) * jag;
    points.push(at(position, 0), at(position, offset), at(end, offset), at(end, 0));
    position = end + 10 + random() * 50;
  }
}
