import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Download, LoaderCircle, Play, Square } from "lucide-react";
import { StartShell } from "@/components/start-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { languageDir, languages } from "@/config/languages";
import { BidiText } from "@/components/bidi-text";
import { testbenchConfig, type TestVariant } from "@/config/testbench";
import { getTestbench, runTestLetter } from "@/lib/testbench.functions";
import { buildCsv, compareDeadlines, gradeDeadlines, gradeQuote, gradeUrgent, letterDeadlines, letterText, testLetters, type DeadlineComparisonItem, type Grade, type TestRun } from "@/lib/testbench";
import { formatDate, localDateInput } from "@/lib/deadlines";
import { downloadFile } from "@/lib/letter-exports";

export const Route = createFileRoute("/test/lauf")({
  head: () => ({ meta: [{ title: "Testbank | Postkompass" }, { name: "description", content: "Modellvergleich mit erfundenen Behördenbriefen, Fristenprüfung und CSV-Auswertung." }, { property: "og:title", content: "Testbank | Postkompass" }, { property: "og:description", content: "Modellvergleich mit erfundenen Behördenbriefen, Fristenprüfung und CSV-Auswertung." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  loader: () => getTestbench(),
  component: TestBench,
  errorComponent: ({ error }) => <StartShell><main id="hauptinhalt" className="page-main"><p role="alert">{error instanceof Error ? error.message : "Fehler"}</p></main></StartShell>,
  notFoundComponent: () => <StartShell><main id="hauptinhalt" className="page-main"><h1>Seite nicht gefunden</h1></main></StartShell>,
});

function toggle<T>(list: T[], item: T): T[] { return list.includes(item) ? list.filter((value) => value !== item) : [...list, item]; }

function TestBench() {
  const { models, error } = Route.useLoaderData();
  const run = useServerFn(runTestLetter);
  const [selected, setSelected] = useState<number[]>(testLetters.map((letter) => letter.nr));
  const [variants, setVariants] = useState<TestVariant[]>(["Text"]);
  const [chosenModels, setChosenModels] = useState<string[]>([]);
  const [language, setLanguage] = useState<string>(testbenchConfig.defaultLanguage);
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const cancelled = useRef(false);

  const jobs = chosenModels.flatMap((modell) => variants.flatMap((variante) => selected.map((nr) => ({ modell, variante, nr }))));

  async function start() {
    cancelled.current = false; setBusy(true);
    for (const [index, job] of jobs.entries()) {
      if (cancelled.current) break;
      const letter = testLetters.find((item) => item.nr === job.nr);
      if (!letter) continue;
      setStatus(`${index + 1} von ${jobs.length}: Brief ${job.nr} · ${job.variante} · ${job.modell}`);
      const today = localDateInput(new Date());
      try {
        const pages = job.variante === "Bild" ? (await import("@/lib/testbench-image")).renderPages(letter.seiten) : [];
        const result = await run({ data: { nr: job.nr, variante: job.variante, modell: job.modell, sprache: language, pages, today } });
        const german = result.german;
        const graded: Partial<TestRun> = german ? {
          frist: gradeDeadlines(letter.erwartet.fristen.map((item) => item.datum), letterDeadlines(german, letter.ankunftsdatum).map((item) => item.date)),
          zitat: gradeQuote(letter.erwartet.zitat_enthaelt, german.fristen.map((item) => item.original_zitat), letterText(letter)),
          dringend: gradeUrgent(letter.erwartet.dringend, german, letter.ankunftsdatum, today),
        } : {};
        setRuns((previous) => [...previous, { id: crypto.randomUUID(), ...job, sprache: language, ...result, ...graded, notizen: "" }]);
      } catch {
        setRuns((previous) => [...previous, { id: crypto.randomUUID(), ...job, sprache: language, jsonGueltig: false, versuche: 0, dauer: 0, fehler: "Anfrage fehlgeschlagen.", notizen: "" }]);
      }
    }
    setStatus(cancelled.current ? "Abgebrochen." : "Fertig."); setBusy(false);
  }

  const update = (id: string, patch: Partial<TestRun>) => setRuns((previous) => previous.map((item) => item.id === id ? { ...item, ...patch } : item));

  return <StartShell><main id="hauptinhalt" className="page-main testbench">
    <h1>Testbank Modellvergleich</h1>
    <p>Nur erfundene Testbriefe. Ergebnisse bleiben nur in dieser Seite und gehen beim Neuladen verloren.</p>
    <fieldset><legend>Briefe</legend>
      <label><input type="checkbox" checked={selected.length === testLetters.length} onChange={(event) => setSelected(event.target.checked ? testLetters.map((letter) => letter.nr) : [])}/> Alle</label>
      {testLetters.map((letter) => <label key={letter.nr}><input type="checkbox" checked={selected.includes(letter.nr)} onChange={() => setSelected(toggle(selected, letter.nr))}/> {letter.nr}. {letter.titel}{letter.seiten.length > 1 ? ` (${letter.seiten.length} Seiten)` : ""}</label>)}
    </fieldset>
    <fieldset><legend>Varianten</legend>
      {testbenchConfig.variants.map((variant) => <label key={variant}><input type="checkbox" checked={variants.includes(variant)} onChange={() => setVariants(toggle(variants, variant))}/> {variant}</label>)}
    </fieldset>
    <fieldset><legend>Modelle</legend>
      {error && <p role="alert">{error}</p>}
      {models.map((model) => <label key={model}><input type="checkbox" checked={chosenModels.includes(model)} onChange={() => setChosenModels(toggle(chosenModels, model))}/> {model}</label>)}
    </fieldset>
    <label className="field-label" htmlFor="test-language">Zielsprache</label>
    <select id="test-language" value={language} onChange={(event) => setLanguage(event.target.value)}>
      <option value="de">Nur Leichtes Deutsch</option>
      {languages.map((item) => <option key={item.code} value={item.code}>{item.label} · {item.native}</option>)}
    </select>
    <div className="testbench-actions">
      <Button variant="action" disabled={busy || jobs.length === 0} onClick={() => { void start(); }}>{busy ? <LoaderCircle className="animate-spin"/> : <Play/>}Testlauf starten ({jobs.length})</Button>
      {busy && <Button variant="outline" onClick={() => { cancelled.current = true; }}><Square/>Abbrechen</Button>}
      <Button variant="outline" disabled={runs.length === 0} onClick={() => downloadFile(buildCsv(runs), "text/csv;charset=utf-8", "postkompass-testlauf.csv")}><Download/>Als CSV herunterladen</Button>
    </div>
    {status && <p role="status">{status}</p>}
    {runs.map((item) => <RunCard key={item.id} run={item} onChange={(patch) => update(item.id, patch)}/>)}
  </main></StartShell>;
}

function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T | undefined; onChange: (value: T) => void }) {
  return <div role="group" aria-label={label} className="testbench-choice"><span>{label}:</span>{options.map((option) => <Button key={option} size="sm" variant={value === option ? "soft" : "outline"} aria-pressed={value === option} onClick={() => onChange(option)}>{option}</Button>)}</div>;
}

function RunCard({ run, onChange }: { run: TestRun; onChange: (patch: Partial<TestRun>) => void }) {
  const grades: Grade[] = ["Ja", "Teilweise", "Nein"];
  const original = testLetters.find((letter) => letter.nr === run.nr);
  const comparison = run.frist === "Teilweise" && original && run.german ? compareDeadlines(original, run.german) : null;
  return <section className="testbench-run" aria-label={`Brief ${run.nr}, ${run.variante}, ${run.modell}`}>
    <h2>Brief {run.nr} · {run.variante} · {run.modell}</h2>
    <p>Frist richtig: <strong>{run.frist ?? "Nein"}</strong> · Zitat richtig: <strong>{run.zitat ?? "Nein"}</strong> · Dringend-Hinweis richtig: <strong>{run.dringend ?? "Nein"}</strong> · JSON gültig: <strong>{run.jsonGueltig ? "Ja" : "Nein"}</strong> · Versuche: {run.versuche} · Dauer: {run.dauer.toFixed(1)} s</p>
    {run.fehler && <p role="alert">{run.fehler}</p>}
    {comparison && <div className="testbench-comparison" role="region" aria-label="Fristenvergleich">
      <h3>Fristenvergleich</h3>
      <div className="testbench-comparison-context"><p>Briefdatum erwartet: {original?.briefdatum ? formatDate(original.briefdatum) : "Nicht angegeben"} · Erkannt: {run.german?.briefdatum ? formatDate(run.german.briefdatum) : "Nicht erkannt"}</p><p>Ankunft: {original ? formatDate(original.ankunftsdatum) : "Unbekannt"} · Erkannte Zustellart: {run.german?.zustellart}</p></div>
      <div className="testbench-deadline-columns"><DeadlineList title="Erwartete Fristen" items={comparison.expected}/><DeadlineList title="Berechnete Fristen" items={comparison.calculated}/></div>
      {original?.erwartet.besonderheit && <p>{original.erwartet.besonderheit}</p>}
    </div>}
    {run.german && <div className="testbench-columns">
      <div><h3>Leichtes Deutsch</h3><p>{run.german.zusammenfassung_de}</p><ul>{run.german.todos.map((todo, index) => <li key={index}>{todo.text_de}</li>)}</ul><h4>Warnungen</h4><ul>{run.german.warnungen.map((warning, index) => <li key={index}>{warning.de}</li>)}</ul></div>
      <div lang={run.sprache} dir={languageDir(run.sprache)}><h3>Übersetzung</h3>{run.target ? <><p><BidiText text={run.target.zusammenfassung_ziel} language={run.sprache}/></p><ul>{run.target.todos.map((todo, index) => <li key={index}><BidiText text={todo.text_ziel} language={run.sprache}/></li>)}</ul><h4>Warnungen</h4><ul>{run.target.warnungen.map((warning, index) => <li key={index}><BidiText text={warning.ziel} language={run.sprache}/></li>)}</ul></> : <p>Keine Übersetzung.</p>}</div>
    </div>}
    <Choice label="Leichtes Deutsch" options={[1, 2, 3, 4, 5] as const} value={run.deutsch as 1 | undefined} onChange={(value) => onChange({ deutsch: value })}/>
    <Choice label="Übersetzung" options={[1, 2, 3, 4, 5] as const} value={run.uebersetzung as 1 | undefined} onChange={(value) => onChange({ uebersetzung: value })}/>
    <Choice label="Warnungen vollständig" options={grades} value={run.warnungen} onChange={(value) => onChange({ warnungen: value })}/>
    <label className="field-label" htmlFor={`notes-${run.id}`}>Notizen</label>
    <Textarea id={`notes-${run.id}`} value={run.notizen} onChange={(event) => onChange({ notizen: event.target.value })}/>
  </section>;
}

function DeadlineList({ title, items }: { title: string; items: DeadlineComparisonItem[] }) {
  return <div><h4>{title}</h4>{items.length === 0 ? <p>Keine Fristen.</p> : <ol className="testbench-deadline-list">{items.map((item, index) => <li key={index}>
    <p><strong>{item.date ? formatDate(item.date) : "Nicht berechenbar"}</strong> · {item.matches ? "Übereinstimmung" : "Abweichung / fehlt auf der anderen Seite"}</p>
    <dl><dt>Fristart</dt><dd>{item.kind}</dd><dt>Ausgangsdatum</dt><dd>{item.trace?.baseDate ? formatDate(item.trace.baseDate) : item.kind.toLowerCase() === "fest" ? "Keines – festes Datum im Brief" : "Nicht angegeben / nicht berechenbar"}</dd><dt>Fristende vor Verschiebung</dt><dd>{item.trace?.unadjustedDate ? formatDate(item.trace.unadjustedDate) : "Nicht angegeben / nicht berechenbar"}</dd><dt>Feiertags-/Wochenendverschiebung</dt><dd>{item.trace?.unadjustedDate ? item.trace.skippedDays.length ? <ul>{item.trace.skippedDays.map((day) => <li key={day.date}>{formatDate(day.date)}: {day.reason}</li>)}</ul> : "Keine" : "Nicht angegeben"}</dd></dl>
    {item.uncertain && <p>Unsichere Berechnung – Frist bitte selbst prüfen.</p>}
    {item.quote && <blockquote>{item.quote}</blockquote>}
  </li>)}</ol>}</div>;
}
