import { describe, expect, it } from "vitest";
import { buildCsv, gradeDeadlines, gradeQuote, testLetters, type TestRun } from "@/lib/testbench";

describe("Testbank-Bewertung", () => {
  it("bewertet Fristen mit Ja, Teilweise und Nein", () => {
    expect(gradeDeadlines(["2026-12-10", "2026-12-20"], ["2026-12-10", "2026-12-20"])).toBe("Ja");
    expect(gradeDeadlines(["2026-12-10", "2026-12-20"], ["2026-12-10"])).toBe("Teilweise");
    expect(gradeDeadlines(["2026-12-10"], ["2026-12-11"])).toBe("Nein");
  });
  it("verlangt Stichwort und wörtliches Vorkommen im Brieftext", () => {
    const text = "Bitte überweisen Sie den Betrag bis zum 10.12.2026.";
    expect(gradeQuote(["bis zum 10.12.2026"], ["Betrag bis zum 10.12.2026"], text)).toBe("Ja");
    expect(gradeQuote(["bis zum 10.12.2026"], ["Zahlen Sie bis zum 10.12.2026"], text)).toBe("Nein");
    expect(gradeQuote(["bis zum 10.12.2026"], ["den Betrag"], text)).toBe("Nein");
  });
  it("exportiert Semikolon-CSV mit BOM und genau den verlangten Spalten", () => {
    const run: TestRun = { id: "a", nr: 1, variante: "Text", modell: "openai/gpt-5", sprache: "ar", jsonGueltig: true, versuche: 1, dauer: 12.34, frist: "Ja", zitat: "Nein", dringend: "Ja", deutsch: 4, uebersetzung: 3, warnungen: "Teilweise", notizen: "gut; aber" };
    const csv = buildCsv([run]);
    expect(csv.startsWith("\uFEFFBrief;Variante;Frist richtig;Zitat richtig;Warnungen vollständig;Dringend-Hinweis richtig;Leichtes Deutsch (1–5);Übersetzung (1–5);JSON gültig;Dauer (Sek.);Modell;Notizen\r\n")).toBe(true);
    expect(csv).toContain('1;Text;Ja;Nein;Teilweise;Ja;4;3;Ja;12,3;openai/gpt-5;"gut; aber"');
  });
  it("lädt alle 12 Testbriefe aus der Datei", () => { expect(testLetters).toHaveLength(12); expect(testLetters.find((letter) => letter.nr === 12)?.seiten.length).toBeGreaterThan(1); });
});
