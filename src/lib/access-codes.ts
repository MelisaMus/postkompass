import { z } from "zod";
import { accessConfig, accessMessages, type AccessMode } from "@/config/access";

export type AccessCode = { code: string; name: string; limit: number; gueltig_bis: string };
/** Speicher enthält nur Hash → Anzahl (+ Datum). Nie Klartext-Codes oder Briefinhalte. */
export type UsageStore = { count(hash: string): Promise<number>; consume(hash: string, limit: number): Promise<number | null> };
export type Quota = { remaining: number; limit: number; ticket: string };
export type AccessInput = { code: string; sessionId: string } | undefined;

const codeSchema = z.object({ code: z.string(), name: z.string(), limit: z.number().int().min(0), gueltig_bis: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export function normalizeCode(code: string): string { return code.trim().toUpperCase(); }

/** Nur nicht erratbare Codes: mindestens 8 Zeichen nach dem Präfix. */
export function isStrongCode(code: string): boolean {
  const [, ...rest] = normalizeCode(code).split("-");
  return /^[A-Z0-9]+(-[A-Z0-9]+)+$/.test(normalizeCode(code)) && rest.join("").length >= accessConfig.minRandomChars;
}

export function parseCodes(raw: string | undefined): AccessCode[] {
  try {
    const parsed = z.array(z.unknown()).parse(JSON.parse(raw ?? "[]"));
    return parsed.flatMap((item) => { const result = codeSchema.safeParse(item); return result.success && isStrongCode(result.data.code) ? [{ ...result.data, code: normalizeCode(result.data.code) }] : []; });
  } catch { return []; }
}

const encoder = new TextEncoder();
const hex = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
export async function sha256Hex(value: string): Promise<string> { return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value))); }
async function hmac(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}

/** Ticket erlaubt die Übersetzung desselben Briefs ohne zweite Zählung. */
export async function createTicket(secret: string, hash: string, now: number): Promise<string> {
  const payload = `${hash}.${now + accessConfig.ticketMs}`;
  return `${payload}.${await hmac(secret, payload)}`;
}
export async function verifyTicket(secret: string, ticket: string | undefined, now: number): Promise<boolean> {
  const [hash, expires, signature] = (ticket ?? "").split(".");
  if (!hash || !expires || !signature || Number(expires) < now) return false;
  return (await hmac(secret, `${hash}.${expires}`)) === signature;
}

export class FailureLimiter {
  private failures = new Map<string, { times: number[]; lockedUntil: number }>();
  isLocked(session: string, now: number): boolean { return (this.failures.get(session)?.lockedUntil ?? 0) > now; }
  record(session: string, now: number): void {
    const entry = this.failures.get(session) ?? { times: [], lockedUntil: 0 };
    entry.times = [...entry.times.filter((time) => now - time < accessConfig.failureWindowMs), now];
    if (entry.times.length >= accessConfig.maxFailures) { entry.lockedUntil = now + accessConfig.lockMs; entry.times = []; }
    this.failures.set(session, entry);
    if (this.failures.size > 5000) this.failures.delete(this.failures.keys().next().value as string);
  }
}

export type AccessDeps = { mode: AccessMode; codes: AccessCode[]; store: UsageStore; limiter: FailureLimiter; secret: string; today: string; now: number };
export type AccessResult<T> = { ok: true; value: T; quota?: Quota | undefined } | { ok: false; message: string };

/** Prüft den Code, führt die Auswertung aus und zählt nur bei Erfolg. */
export async function withAccessCode<T>(deps: AccessDeps, access: AccessInput, run: () => Promise<T>): Promise<AccessResult<T>> {
  if (deps.mode === "offen") return { ok: true, value: await run() };
  const code = normalizeCode(access?.code ?? "");
  const session = access?.sessionId ?? "";
  if (!code || !session) return { ok: false, message: accessMessages.missing };
  if (deps.limiter.isLocked(session, deps.now)) return { ok: false, message: accessMessages.locked };
  const entry = deps.codes.find((item) => item.code === code);
  if (!entry) { deps.limiter.record(session, deps.now); return { ok: false, message: accessMessages.invalid }; }
  const hash = await sha256Hex(entry.code);
  if (deps.today > entry.gueltig_bis || (await deps.store.count(hash)) >= entry.limit) return { ok: false, message: accessMessages.exhausted };
  const value = await run();
  const used = await deps.store.consume(hash, entry.limit);
  return { ok: true, value, quota: { remaining: Math.max(0, entry.limit - (used ?? entry.limit)), limit: entry.limit, ticket: await createTicket(deps.secret, hash, deps.now) } };
}
