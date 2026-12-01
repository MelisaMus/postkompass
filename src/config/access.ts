import { legal } from "./legal";

/** Zugangscodes für die Testphase. Werte zentral hier ändern. */
export const accessConfig = {
  modeEnv: "ZUGANG_MODUS",
  codesEnv: "ZUGANGSCODES",
  minRandomChars: 8,
  maxFailures: 10,
  failureWindowMs: 60 * 60 * 1000,
  lockMs: 15 * 60 * 1000,
  ticketMs: 2 * 60 * 60 * 1000,
} as const;

export type AccessMode = "offen" | "code";

export const accessMessages = {
  missing: "Bitte gib deinen Zugangscode ein.",
  invalid: "Dieser Code ist nicht gültig. Bitte prüfe die Schreibweise.",
  exhausted: `Die Test-Auswertungen für diesen Code sind aufgebraucht. Melde dich gern bei ${legal.email}, wenn du weitertesten möchtest.`,
  locked: "Zu viele falsche Versuche. Bitte warte eine Viertelstunde und versuche es dann erneut.",
  unavailable: "Der Zugangscode konnte gerade nicht geprüft werden. Bitte später erneut versuchen.",
} as const;
