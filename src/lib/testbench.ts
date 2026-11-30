import { z } from "zod";
import testLetterData from "@/test/testbriefe.json";
import { testbenchConfig, type TestVariant } from "@/config/testbench";
import { businessDayAdjustment, calculateDeadline, type DeadlineTrace } from "./calculate-deadlines";
import { expectedDeadlineInputs } from "@/config/testbench-deadlines";
import { urgentAdvice } from "./urgent-advice";
import { joinReviewedPages } from "./analysis-input";
import type { Letter } from "./letter-schema";

export const testLetterSchema = z.object({
  nr: z.number().int(), titel: z.string(), briefdatum: z.string().nullable().optional(), ankunftsdatum: z.string(),
  seiten: z.array(z.string().min(1)).min(1),
  erwartet: z.object({
    fristen: z.array(z.object({ datum: z.string(), art: z.string() }).passthrough()),
    termine: z.array(z.object({ datum: z.string(), uhrzeit: z.string() }).passthrough()),
    dringend: z.boolean(), zitat_enthaelt: z.array(z.string()),
    warnungen_stichworte: z.array(z.string()).optional(), besonderheit: z.string().optional(),
  }).passthrough(),
});
export type TestLetter = z.infer<typeof testLetterSchema>;
export const testLetters: TestLetter[] = z.array(testLetterSchema).parse(testLetterData.briefe);

/** Gesamttext aller Seiten, so wie der Textweg ihn sendet. */
export function letterText(letter: TestLetter): string { return joinReviewedPages(letter.seiten); }

export type Grade = "Ja" | "Teilweise" | "Nein";
const normalize = (value: string) => value.replace(/\s+/g, " ").trim().toLowerCase();

export function letterDeadlines(letter: Letter, arrivalDate: string) {
  return letter.fristen.map((deadline) => calculateDeadline(deadline, { letterDate: letter.briefdatum, arrivalDate, delivery: letter.zustellart }));
}

export type DeadlineComparisonItem = { date: string | null; kind: string; trace: DeadlineTrace | undefined; matches: boolean; uncertain: boolean; quote?: string };
export function compareDeadlines(expected: TestLetter, found: Letter): { expected: DeadlineComparisonItem[]; calculated: DeadlineComparisonItem[] } {
  const calculated = letterDeadlines(found, expected.ankunftsdatum);
  return {
    expected: expected.erwartet.fristen.map((deadline, index) => {
      const input = expectedDeadlineInputs[expected.nr]?.[index];
      return { date: deadline.datum, kind: deadline.art, matches: calculated.some((item) => item.date === deadline.datum), uncertain: false,
        trace: input ? { ...input, skippedDays: input.baseDate ? businessDayAdjustment(input.unadjustedDate).skippedDays : [] } : undefined };
    }),
    calculated: calculated.map((deadline, index) => {
      const source = found.fristen[index];
      const kind = source?.typ === "fest" ? "Fest" : `Relativ: ${source?.dauer ?? "?"} ${source?.einheit ?? "?"} ab ${source?.bezug ?? "?"}`;
      return { date: deadline.date, kind, trace: deadline.trace, matches: expected.erwartet.fristen.some((item) => item.datum === deadline.date), uncertain: deadline.uncertain, quote: deadline.quote };
    }),
  };
}

/** Ja = alle erwarteten Fristen gefunden (und keine erfunden, falls keine erwartet), Teilweise = mindestens eine, sonst Nein. */
export function gradeDeadlines(expected: string[], found: (string | null)[]): Grade {
  const dates = new Set(found.filter((date): date is string => !!date));
  if (expected.length === 0) return dates.size === 0 ? "Ja" : "Nein";
  const hits = expected.filter((date) => dates.has(date)).length;
  return hits === expected.length ? "Ja" : hits > 0 ? "Teilweise" : "Nein";
}

/** Ja, wenn ein Zitat das Stichwort enthält UND wörtlich im Brieftext steht. Ohne erwartete Stichwörter: Ja nur ohne Zitat. */
export function gradeQuote(keywords: string[], quotes: string[], letterText: string): Grade {
  const source = normalize(letterText);
  const used = quotes.filter((quote) => quote.trim());
  if (!keywords.length) return used.every((quote) => source.includes(normalize(quote))) ? "Ja" : "Nein";
  return used.some((quote) => keywords.some((keyword) => normalize(quote).includes(normalize(keyword))) && source.includes(normalize(quote))) ? "Ja" : "Nein";
}

export function gradeUrgent(expected: boolean, letter: Letter, arrivalDate: string, today: string): Grade {
  return (urgentAdvice(letter, letterDeadlines(letter, arrivalDate), today) !== null) === expected ? "Ja" : "Nein";
}

export type TestRun = {
  id: string; nr: number; variante: TestVariant; modell: string; sprache: string;
  jsonGueltig: boolean; versuche: number; dauer: number; fehler?: string;
  german?: Letter; target?: Letter;
  frist?: Grade; zitat?: Grade; dringend?: Grade;
  deutsch?: number; uebersetzung?: number; warnungen?: Grade; notizen: string;
};

function cell(value: string | number | undefined): string {
  const text = value === undefined ? "" : String(value);
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

type CsvValues<Columns extends readonly string[]> = { [Index in keyof Columns]: string | number | undefined };
export function buildCsv(runs: TestRun[]): string {
  const rows = runs.map((run) => {
    const values: CsvValues<typeof testbenchConfig.csvColumns> = [run.nr, run.variante, run.frist ?? "Nein", run.zitat ?? "Nein", run.warnungen, run.dringend ?? "Nein", run.deutsch, run.uebersetzung, run.jsonGueltig ? "Ja" : "Nein", run.dauer.toFixed(1).replace(".", ","), run.modell, run.notizen];
    return values.map(cell).join(";");
  });
  return "\uFEFF" + [testbenchConfig.csvColumns.join(";"), ...rows].join("\r\n") + "\r\n";
}
