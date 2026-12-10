import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createProfileStore } from "@lotus-yunzai/account";
import { issueScopedBusinessIdentity } from "../../lib/scoped-business-identity.ts";
import { createAtlasMaintenance } from "./maintenance.ts";

test("opaque Atlas maintenance requires an explicit current host-maintenance capability", async () => {
  const root = await mkdtemp(join(tmpdir(), "atlas-scoped-maintenance-"));
  const principal = "a".repeat(64), owner = `qqbot_${principal}`;
  let current = true;
  const base = { principal, realmKey: "b".repeat(64), conversationKey: "room", authRevision: "fixture-v1", protocolActor: "synthetic-actor", storageOwnerKey: owner,
    dataRoot: root, store: createProfileStore(join(root, "profiles")), signal: new AbortController().signal, current: () => current };
  const ordinary = issueScopedBusinessIdentity(base), operator = issueScopedBusinessIdentity({ ...base, permissions: ["host-maintenance"] });
  const commands = createAtlasMaintenance(root, { dataOverride: root }).commands;
  try {
    expect(await commands["#更新图鉴"]("bad", { profileOwner: ordinary, atlasMaintenance: true })).toContain("主人");
    expect(await commands["#更新图鉴"]("bad", { profileOwner: { ...operator }, atlasMaintenance: true })).toContain("主人");
    expect(await commands["#更新图鉴"]("bad", { profileOwner: operator })).not.toContain("主人");
    expect(await commands["#重置图鉴"]("", { profileOwner: operator })).toContain("显式图鉴数据目录");
    current = false;
    expect(await commands["#检查图鉴更新"]("", { profileOwner: operator })).toContain("主人");
  } finally { await rm(root, { recursive: true, force: true }); }
});
