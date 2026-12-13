import { expect, test } from "bun:test";
import { skillPages } from "./skill-pages.ts";

test("tall skill panels keep group labels with their first skill and preserve order", () => {
  const panels = [2000, 100, 1500, 500, 2000].map(height => [{ height }]);
  const headings = new Set([panels[1]!]);
  const pages = skillPages(panels, headings, 300, 16, 4);
  expect(pages.map(p => p.length)).toEqual([1, 3, 1]);
  expect(pages.flat()).toEqual(panels);
  expect(skillPages(panels, headings, 300, 16, 1)).toEqual([panels]);
});

test("a single oversized skill stays intact for scale fallback", () => {
  const panels = [60, 4100, 200].map(height => [{ height }]);
  expect(skillPages(panels, new Set([panels[0]!]), 300, 16, 4)).toEqual([panels.slice(0, 2), panels.slice(2)]);
  expect(skillPages([], new Set<typeof panels[number]>(), 300, 16, 4)).toEqual([]);
});
