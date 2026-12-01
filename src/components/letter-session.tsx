import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Letter } from "@/lib/letter-schema";
import type { Quota } from "@/lib/access-codes";
import type { AccessMode } from "@/config/access";
import { getAccessMode } from "@/lib/analyze-letter.functions";

export type LetterSessionData = { letter: Letter; arrivalDate: string; today: string; quota?: Quota | undefined };
type Access = { mode: AccessMode; code: string; setCode: (code: string) => void; sessionId: string };
const SessionContext = createContext<{ session: LetterSessionData | null; setSession: (value: LetterSessionData | null) => void; access: Access } | null>(null);

export function LetterSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<LetterSessionData | null>(null);
  // Zugangscode nur im Arbeitsspeicher der Seite, nie in localStorage.
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<AccessMode>("offen");
  const [sessionId, setSessionId] = useState("");
  useEffect(() => {
    setSessionId(crypto.randomUUID());
    getAccessMode().then((result) => setMode(result.mode)).catch(() => undefined);
  }, []);
  return <SessionContext.Provider value={{ session, setSession, access: { mode, code, setCode, sessionId } }}>{children}</SessionContext.Provider>;
}

export function useLetterSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("Letter session provider missing");
  return value;
}

const noAccess: Access = { mode: "offen", code: "", setCode: () => undefined, sessionId: "" };
export function useAccess(): Access { return useContext(SessionContext)?.access ?? noAccess; }
