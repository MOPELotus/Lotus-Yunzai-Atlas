import { createTranslator as createTextTranslator } from "../../packages/i18n/index.ts";
import messageCatalog from "./i18n/zh-CN.json";
const $t = createTextTranslator("atlas", messageCatalog.messages);
import { defaultAtlasLocale } from "./locale.ts";
import type { Game } from "./catalog.ts";
import { atlasSourceOrigin, readAtlasSourceBytes } from "./source-transport.ts";
import type { StarrailRotationPage } from "./maze-source-data.ts";
import { isMonsterGroupPage } from "./monster-group-data.ts";
import { object } from "./source-values.ts";
import { validateAtlasCandidate, type AtlasCandidatePage, type AtlasCandidateValidation } from "./validate-candidate.ts";

export const atlasManifestUrl = `${atlasSourceOrigin}/manifest.json`;
export type AtlasVersionChannel = "live" | "latest";

const maxManifestBytes = 1024 * 1024;
const versions = /^(0|[1-9]\d{0,7})(?:\.(?:0|[1-9]\d{0,7})){1,3}(?:\+(?:0|[1-9]\d{0,14}))?$/u;

const pageIds = {
  gi: { versioned: ["character", "weapon", "artifact", "achievement/achievement", "monster", "gcg"],
    challenge: ["tower", "rolecombat", "leyline"] },
  hsr: { versioned: ["character", "lightcone", "relicset", "achievement/achievement", "monster", "monstervalue", "EliteGroup", "HardLevelGroup", "InfiniteEliteGroup"],
    challenge: ["maze", "maze_boss", "maze_extra", "maze_peak"] },
  zzz: { versioned: ["character", "weapon", "equipment", "bangboo", "achievement/achievement", "monster"],
    challenge: ["boss", "shiyu"] },
} as const;

export type AtlasPlanPage = Readonly<Pick<AtlasCandidatePage, "game" | "pageId">>;

type AtlasPlanEntry = AtlasPlanPage & { readonly localVersion?: string } & (
  { readonly kind: "versioned"; readonly action: "current" | "fetch"; readonly targetVersion: string } |
  { readonly kind: "versioned"; readonly action: "review"; readonly reason: "manifest-unavailable" | "local-unverified" } |
  { readonly kind: "versioned"; readonly action: "review"; readonly reason: "unproven-upgrade"; readonly targetVersion: string } |
  { readonly kind: "challenge"; readonly action: "audit-rotation" }
);

export interface AtlasUpdatePlan {
  readonly entries: readonly AtlasPlanEntry[];
  readonly candidateRequirements: readonly AtlasCandidatePage[];
}

const trackedPages = (Object.keys(pageIds) as Game[]).flatMap((game) =>
  (["versioned", "challenge"] as const).flatMap((kind) => pageIds[game][kind].map((pageId) => ({ game, pageId, kind }))));

function version(value: unknown): value is string {
  return typeof value === "string" && versions.test(value);
}

export function atlasManifestVersion(manifest: unknown, game: Game, channel: AtlasVersionChannel): string | undefined {
  const listing = object(object(manifest)[game]);
  const selected = listing[channel];
  if (version(selected) && (!selected.includes("+") || game !== "gi" && channel === "latest") &&
    Array.isArray(listing.available) && listing.available.includes(selected)) return selected;
}

export function isNewerAtlasVersion(target: string, local: string, game: Game): boolean {
  if (!version(target) || (game === "gi" && target.includes("+"))) return false;
  if (!version(local) || (game === "gi" && local.includes("+"))) return false;
  const [targetCore = "", targetBuild] = target.split("+");
  const [localCore = "", localBuild] = local.split("+");
  const targetParts = targetCore.split(".").map(Number);
  const localParts = localCore.split(".").map(Number);
  for (let index = 0; index < Math.max(targetParts.length, localParts.length); index++) {
    const difference = (targetParts[index] ?? 0) - (localParts[index] ?? 0);
    if (difference) return difference > 0;
  }
  return targetBuild !== undefined && (localBuild !== undefined || game === "hsr") &&
    Number(targetBuild) > Number(localBuild ?? 0);
}

function planVersionedPage(page: AtlasPlanPage & { readonly localVersion?: string },
  local: AtlasCandidateValidation | undefined, target: string | undefined): AtlasPlanEntry {
  if (local && !local.ok) return { ...page, kind: "versioned", action: "review", reason: "local-unverified" };
  if (!target) return { ...page, kind: "versioned", action: "review", reason: "manifest-unavailable" };
  if (page.localVersion === target) return { ...page, kind: "versioned", action: "current", targetVersion: target };
  if (page.localVersion && !isNewerAtlasVersion(target, page.localVersion, page.game)) {
    return { ...page, kind: "versioned", action: "review", reason: "unproven-upgrade", targetVersion: target };
  }
  return { ...page, kind: "versioned", action: "fetch", targetVersion: target };
}

function buildPlan(entries: AtlasPlanEntry[]): AtlasUpdatePlan {
  const candidateRequirements = entries.flatMap((entry) => entry.action === "fetch"
    ? [{ game: entry.game, pageId: entry.pageId, version: entry.targetVersion }] : []);
  return { entries, candidateRequirements };
}

/** Pass undefined only for an explicitly empty installation. An invalid snapshot never authorizes writes. */
export function planAtlasUpdate(manifest: unknown, local: AtlasCandidateValidation | undefined,
  scope?: readonly AtlasPlanPage[], channel?: AtlasVersionChannel): AtlasUpdatePlan {
  const entries: AtlasPlanEntry[] = [];
  if (scope?.some(({ game, pageId }) => !trackedPages.some((page) => page.game === game && page.pageId === pageId))) {
    throw new TypeError($t("update-plan.text_1e411d53d0"));
  }
  for (const page of trackedPages) {
    const { game, pageId, kind } = page;
    if (scope && !scope.some((item) => item.game === game && item.pageId === pageId)) continue;
    const existing = local?.pages.find((item) => item.game === game && item.pageId === pageId && (item.locale ?? defaultAtlasLocale) === defaultAtlasLocale);
    const current = { game, pageId, ...(existing ? { localVersion: existing.version } : {}) };
    if (kind === "challenge") {
      entries.push({ ...current, kind, action: "audit-rotation" });
      continue;
    }
    const requireLive = (game === "zzz" && (pageId === "character" || pageId === "monster" ||
      pageId === "equipment" || pageId === "weapon" || pageId === "achievement/achievement")) ||
      (game === "hsr" && (pageId === "relicset" || pageId === "monster" || pageId === "monstervalue" || isMonsterGroupPage(pageId))) || (game === "gi" && (pageId === "artifact" || pageId === "gcg"));
    const target = atlasManifestVersion(manifest, game, channel ?? (requireLive ? "live" : "latest"));
    entries.push(planVersionedPage(current, local, target));
  }
  return buildPlan(entries);
}

/** ZZZ challenge acquisition uses the published build and verifies each source window separately. */
export function planPublishedChallengeRefresh(manifest: unknown, local: AtlasCandidateValidation,
  scope: { game: "zzz"; pageId: "boss" | "shiyu" } | { game: "hsr"; pageId: StarrailRotationPage },
  channel: AtlasVersionChannel = "live"): AtlasUpdatePlan {
  const existing = local.pages.find(({ game, pageId, locale = defaultAtlasLocale }) =>
    game === scope.game && pageId === scope.pageId && locale === defaultAtlasLocale);
  if (!existing) return buildPlan([{ ...scope, kind: "versioned", action: "review", reason: "local-unverified" }]);
  return buildPlan([planVersionedPage({ ...scope, localVersion: existing.version }, local, atlasManifestVersion(manifest, scope.game, channel))]);
}

export async function fetchAtlasManifest(signal?: AbortSignal): Promise<unknown> {
  const bytes = await readAtlasSourceBytes(atlasManifestUrl, "application/json", maxManifestBytes, false, signal, fetch, { retry: true });
  if (!bytes) throw new Error($t("update-plan.text_388c6936a6"));
  return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
}

if (import.meta.main) {
  const [directory, manifestFile, ...extra] = Bun.argv.slice(2);
  if (!directory || extra.length) {
    console.error($t("update-plan.text_08b7a6f73a"));
    process.exitCode = 2;
  } else {
    try {
      const local = await validateAtlasCandidate(directory);
      const manifest = manifestFile ? await Bun.file(manifestFile).json() : await fetchAtlasManifest();
      const plan = planAtlasUpdate(manifest, local);
      console.log(JSON.stringify(plan, null, 2));
      if (plan.entries.some(({ action }) => action === "review")) process.exitCode = 1;
    } catch {
      console.error($t("update-plan.text_8cf7c78f9b"));
      process.exitCode = 1;
    }
  }
}
