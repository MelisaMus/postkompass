/** Testbank für den Modellvergleich; nur aktiv, wenn die Server-Variable TESTMODUS genau "true" ist. */
export const testbenchConfig = {
  envFlag: "TESTMODUS",
  defaultLanguage: "ar",
  surface: "responses",
  variants: ["Bild", "Text"] as const,
  csvColumns: ["Brief", "Variante", "Frist richtig", "Zitat richtig", "Warnungen vollständig", "Dringend-Hinweis richtig", "Leichtes Deutsch (1–5)", "Übersetzung (1–5)", "JSON gültig", "Dauer (Sek.)", "Modell", "Notizen"] as const,
  image: { width: 1240, height: 1754, fontPt: 11 },
};
export type TestVariant = (typeof testbenchConfig.variants)[number];
