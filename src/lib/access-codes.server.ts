import { accessConfig, type AccessMode } from "@/config/access";
import { FailureLimiter, parseCodes, verifyTicket, type AccessDeps, type UsageStore } from "./access-codes";

// Fehlversuche je Seitensitzung, nur im Arbeitsspeicher dieser Server-Instanz (keine IP).
const limiter = new FailureLimiter();

export function accessMode(): AccessMode { return process.env[accessConfig.modeEnv] === "code" ? "code" : "offen"; }
const ticketSecret = () => `ticket:${process.env[accessConfig.codesEnv] ?? ""}`;

const dbStore: UsageStore = {
  async count(hash) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("access_code_usage").select("anzahl").eq("code_hash", hash).maybeSingle();
    if (error) throw new Error("access_store");
    return data?.anzahl ?? 0;
  },
  async consume(hash, limit) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("consume_access_code", { _hash: hash, _limit: limit });
    if (error) throw new Error("access_store");
    return typeof data === "number" ? data : null;
  },
};

export function serverAccessDeps(): AccessDeps {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  return { mode: accessMode(), codes: parseCodes(process.env[accessConfig.codesEnv]), store: dbStore, limiter, secret: ticketSecret(), today, now: Date.now() };
}
export async function translationAllowed(ticket: string | undefined): Promise<boolean> {
  return accessMode() === "offen" || verifyTicket(ticketSecret(), ticket, Date.now());
}
