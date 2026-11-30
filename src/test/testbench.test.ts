import { describe, expect, it } from "vitest";
import { buildCsv, compareDeadlines, gradeDeadlines, gradeQuote, testLetters, type TestRun } from "@/lib/testbench";
import { letterSchema } from "@/lib/letter-schema";

function parseCsv(csv: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let value = ""; let quoted = false;
  const input = csv.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (char === '"') {
      if (quoted && input[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && char === ";") { row.push(value); value = ""; }
    else if (!quoted && (char === "\r" || char === "\n")) {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(value); rows.push(row); row = []; value = "";
    } else value += char;
  }
  return rows;
}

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
  it("hat exakt die zwölf Kopfspalten mit unveränderten Leerzeichen", () => {
    expect(parseCsv(buildCsv([]))).toEqual([["Brief", "Variante", "Frist richtig", "Zitat richtig", "Warnungen vollständig", "Dringend-Hinweis richtig", "Leichtes Deutsch (1–5)", "Übersetzung (1–5)", "JSON gültig", "Dauer (Sek.)", "Modell", "Notizen"]]);
  });
  it("exportiert pro Datensatz genau zwölf Werte, auch mit Semikolon, Zeilenumbrüchen und Anführungszeichen", () => {
    const base: TestRun = { id: "csv", nr: 8, variante: "Text", modell: "test/model", sprache: "de", jsonGueltig: true, versuche: 1, dauer: 1.25, notizen: "" };
    const notes = ['gut; aber "prüfen"', "Zeile eins\nZeile zwei", "Zeile eins\r\nZeile zwei", "einfach", ""];
    const csv = buildCsv(notes.map((notizen) => ({ ...base, notizen })));
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(6);
    for (const row of rows) expect(row).toHaveLength(12);
    expect(rows.slice(1).map((row) => row[11])).toEqual(notes);
    expect(csv).toContain('"gut; aber ""prüfen"""');
    expect(csv).toContain('"Zeile eins\nZeile zwei"');
    expect(csv).toContain('"Zeile eins\r\nZeile zwei"');
  });
  it("zeigt bei Teilweise beide Sollfristen und die abweichende berechnete Frist mit Ausgangsdatum", () => {
    const expected = testLetters.find((letter) => letter.nr === 8);
    if (!expected) throw new Error("Testbrief 8 fehlt");
    const found = letterSchema.parse({ absender: "Gericht", absender_ziel: "", briefart: "Klage", briefart_ziel: "", briefdatum: "2026-12-07", aktenzeichen_vorhanden: false, zustellart: "andere", lesbarkeit: "gut", zusammenfassung_de: "Test", zusammenfassung_ziel: "", todos: [], fristen: [
      { id: "a", typ: "relativ", datum: null, original_zitat: "zwei Wochen ab Zustellung", dauer: 2, einheit: "wochen", bezug: "zugang" },
      { id: "b", typ: "relativ", datum: null, original_zitat: "zwei weiteren Wochen", dauer: 3, einheit: "wochen", bezug: "zugang" },
    ], termine: [], unterlagen: [], warnungen: [], unsicherheiten: [], unsicherheiten_ziel: [], rechtsbehelf_vorhanden: true, dringend_beratung: false, dringend_grund: null, dringend_hinweis_de: "", dringend_hinweis_ziel: "" });
    const comparison = compareDeadlines(expected, found);
    expect(gradeDeadlines(comparison.expected.map((item) => item.date ?? ""), comparison.calculated.map((item) => item.date))).toBe("Teilweise");
    expect(comparison.expected.map((item) => [item.date, item.trace?.baseDate, item.matches])).toEqual([["2026-12-23", "2026-12-09", true], ["2027-01-06", "2026-12-23", false]]);
    expect(comparison.calculated.map((item) => [item.date, item.trace?.baseDate, item.matches])).toEqual([["2026-12-23", "2026-12-09", true], ["2026-12-30", "2026-12-09", false]]);
    expect(comparison.calculated[1]?.kind).toBe("Relativ: 3 wochen ab zugang");
  });
  it("zeigt Neujahr und das folgende Wochenende im erwarteten Rechenweg, ohne das Soll-Enddatum zu ersetzen", () => {
    const expected = testLetters.find((letter) => letter.nr === 10);
    if (!expected) throw new Error("Testbrief 10 fehlt");
    const found = letterSchema.parse({ absender: "Test", absender_ziel: "", briefart: "Test", briefart_ziel: "", briefdatum: null, aktenzeichen_vorhanden: false, zustellart: "unklar", lesbarkeit: "gut", zusammenfassung_de: "Test", zusammenfassung_ziel: "", todos: [], fristen: [], termine: [], unterlagen: [], warnungen: [], unsicherheiten: [], unsicherheiten_ziel: [], rechtsbehelf_vorhanden: false, dringend_beratung: false, dringend_grund: null, dringend_hinweis_de: "", dringend_hinweis_ziel: "" });
    const item = compareDeadlines(expected, found).expected[0];
    expect(item?.date).toBe("2027-01-04");
    expect(item?.trace?.unadjustedDate).toBe("2027-01-01");
    expect(item?.trace?.skippedDays).toEqual([{ date: "2027-01-01", reason: "Neujahr" }, { date: "2027-01-02", reason: "Samstag" }, { date: "2027-01-03", reason: "Sonntag" }]);
  });
});
