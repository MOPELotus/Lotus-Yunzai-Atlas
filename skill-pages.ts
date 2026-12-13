// Keep room for the configured footer and cap height independently of encoded bytes.
export const skillPagePixels = 14_000;

export function skillPages<T extends { height: number }>(
  panels: T[][], headings: ReadonlySet<T[]>, frame: number, gap: number, scale: number,
) {
  const cost = (panel: T[]) => panel.reduce((n, block) => n + block.height, gap);
  const groups: T[][][] = [];
  let current: T[][] = [], height = frame;
  for (const [i, panel] of panels.entries()) {
    const extra = cost(panel);
    const next = panels[i + 1];
    const needed = extra + (headings.has(panel) && next ? cost(next) : 0);
    if (current.length && !headings.has(current.at(-1)!) && (height + needed) * scale > skillPagePixels) {
      groups.push(current);
      current = [];
      height = frame;
    }
    current.push(panel);
    height += extra;
  }
  if (current.length) groups.push(current);
  return groups;
}
