import { describe, expect, it } from "vitest";
import { accessMessages } from "@/config/access";
import { FailureLimiter, parseCodes, sha256Hex, verifyTicket, withAccessCode, type AccessDeps, type UsageStore } from "@/lib/access-codes";

function memoryStore() {
  const rows = new Map<string, number>();
  const store: UsageStore = {
    async count(hash) { return rows.get(hash) ?? 0; },
    async consume(hash, limit) { const used = rows.get(hash) ?? 0; if (used >= limit) return null; rows.set(hash, used + 1); return used + 1; },
  };
  return { rows, store };
}
const codes = parseCodes(JSON.stringify([
  { code: "SAGA-7K4P-Q2X9", name: "SAGA", limit: 2, gueltig_bis: "2027-01-15" },
  { code: "ALT-ABCD-EFGH", name: "Alt", limit: 5, gueltig_bis: "2026-01-01" },
]));
const access = (code: string) => ({ code, sessionId: "6f1d1f7e-1b6a-4f43-9a8a-2f4b1c1d0e01" });
function deps(store: UsageStore, mode: "offen" | "code" = "code"): AccessDeps {
  return { mode, codes, store, limiter: new FailureLimiter(), secret: "s", today: "2026-12-01", now: 1_000 };
}

describe("Zugangscodes", () => {
  it("gültiger Code zählt herunter", async () => {
    const { store } = memoryStore();
    const first = await withAccessCode(deps(store), access("saga-7k4p-q2x9"), async () => "ok");
    expect(first.ok && first.quota).toMatchObject({ remaining: 1, limit: 2 });
  });
  it("Fehler zählt nicht", async () => {
    const { store, rows } = memoryStore();
    await expect(withAccessCode(deps(store), access("SAGA-7K4P-Q2X9"), async () => { throw new Error("ai"); })).rejects.toThrow();
    expect([...rows.values()]).toEqual([]);
  });
  it("Analyse + Übersetzung zählen zusammen als 1", async () => {
    const { store, rows } = memoryStore();
    const result = await withAccessCode(deps(store), access("SAGA-7K4P-Q2X9"), async () => "ok");
    expect(result.ok && await verifyTicket("s", result.quota?.ticket, 2_000)).toBe(true);
    expect([...rows.values()]).toEqual([1]);
    expect(await verifyTicket("s", "x.1.y", 2_000)).toBe(false);
  });
  it("abgelaufener, aufgebrauchter und falscher Code wird abgelehnt", async () => {
    const { store } = memoryStore();
    const d = deps(store);
    expect(await withAccessCode(d, access("ALT-ABCD-EFGH"), async () => "ok")).toEqual({ ok: false, message: accessMessages.exhausted });
    await withAccessCode(d, access("SAGA-7K4P-Q2X9"), async () => "ok");
    await withAccessCode(d, access("SAGA-7K4P-Q2X9"), async () => "ok");
    expect(await withAccessCode(d, access("SAGA-7K4P-Q2X9"), async () => "ok")).toEqual({ ok: false, message: accessMessages.exhausted });
    expect(await withAccessCode(d, access("SAGA-FALSCH-00"), async () => "ok")).toEqual({ ok: false, message: accessMessages.invalid });
  });
  it("sperrt nach 10 Fehlversuchen", async () => {
    const d = deps(memoryStore().store);
    for (let i = 0; i < 10; i++) await withAccessCode(d, access("NEIN-12345678"), async () => "ok");
    expect(await withAccessCode(d, access("SAGA-7K4P-Q2X9"), async () => "ok")).toEqual({ ok: false, message: accessMessages.locked });
  });
  it("speichert keinen Klartext-Code und keinen Briefinhalt", async () => {
    const { store, rows } = memoryStore();
    await withAccessCode(deps(store), access("SAGA-7K4P-Q2X9"), async () => "Briefinhalt Jobcenter");
    expect([...rows.keys()]).toEqual([await sha256Hex("SAGA-7K4P-Q2X9")]);
    expect(JSON.stringify([...rows])).not.toMatch(/SAGA|Jobcenter/);
  });
  it("Modus offen verhält sich wie bisher", async () => {
    const { store, rows } = memoryStore();
    expect(await withAccessCode(deps(store, "offen"), undefined, async () => "ok")).toEqual({ ok: true, value: "ok" });
    expect(rows.size).toBe(0);
  });
  it("lehnt erratbare Codes in der Konfiguration ab", () => {
    expect(parseCodes(JSON.stringify([{ code: "SAGA-123", name: "x", limit: 1, gueltig_bis: "2027-01-01" }]))).toEqual([]);
  });
});
