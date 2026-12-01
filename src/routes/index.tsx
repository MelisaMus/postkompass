import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, ArrowUp, ArrowDown, CalendarDays, Camera, FileText, LoaderCircle, LockKeyhole, ShieldCheck, Languages, UserX, DatabaseZap, Info, Type, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { StartShell } from "@/components/start-shell";
import { LetterRedactor } from "@/components/letter-redactor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getLanguage, languages, type LanguageCode } from "@/config/languages";
import { localDateInput } from "@/lib/deadlines";
import { analyzeLetter } from "@/lib/analyze-letter.functions";
import { useLetterSession } from "@/components/letter-session";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analysisInput, requestConfig, type AnalysisInput } from "@/config/analysis";
import { reviewedAnalysisInput } from "@/lib/analysis-input";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Postkompass – Behördenbriefe verstehen" },
    { name: "description", content: "Behördenbrief fotografieren, hochladen oder als Text einfügen und mit KI in Leichtem Deutsch und deiner Sprache erklären lassen." },
    { property: "og:title", content: "Postkompass – Behördenbriefe verstehen" },
    { property: "og:description", content: `Gemeinsam Klarheit finden: Behördenbriefe in Leichtem Deutsch und ${languages.length} weiteren Sprachen.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function FilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? <img src={url} alt="Vorschau des ausgewählten Briefes"/> : <FileText size={27}/>;
}

function Index() {
  const navigate = useNavigate();
  const analyze = useServerFn(analyzeLetter);
  const { setSession, access } = useLetterSession();
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<{ id: string; file: File }[]>([]);
  const [textOpen, setTextOpen] = useState(false);
  const [text, setText] = useState("");
  const [arrival, setArrival] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("ro");
  const [translate, setTranslate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [prepared, setPrepared] = useState<{ pages: string[]; text: string } | null>(null);
  const [inputMode, setInputMode] = useState<AnalysisInput>(analysisInput);
  useEffect(() => { setArrival(localDateInput(new Date())); setSession(null); }, [setSession]);

  async function submit() {
    if (busy || (!files.length && !text.trim())) return;
    if (!arrival) { setError("Bitte das Ankunftsdatum auswählen."); return; }
    setBusy(true); setError("");
    try {
      const { prepareLetter } = await import("@/lib/prepare-letter");
      const pages = await prepareLetter(files.map((item) => item.file), setProgress);
      setPrepared({ pages, text: text.trim() });
    } catch (failure) {
      setError(failure instanceof Error && /^(Das Bild|Die PDF|Der Brief ist zu groß|Bitte höchstens)/.test(failure.message) ? failure.message : "Die Anfrage konnte nicht abgeschlossen werden. Bitte erneut versuchen.");
    } finally { setBusy(false); setProgress(""); }
  }

  async function sendReviewed(pages: string[], cleanText: string) {
    if (!arrival) throw new Error("Bitte das Ankunftsdatum auswählen.");
    const today = localDateInput(new Date());
    const response = await analyze({ data: { ...reviewedAnalysisInput(inputMode, pages, cleanText), arrivalDate: arrival, today, access: access.mode === "code" ? { code: access.code, sessionId: access.sessionId } : undefined } });
    if (!response.ok) throw new Error(response.message);
    setText(""); setFiles([]);
    setSession({ letter: response.letter, arrivalDate: arrival, today, quota: response.quota });
    await navigate({ to: "/ergebnis", search: { sprache: translate ? language : "de" } });
  }

  function reorder(id: string, direction: -1 | 1) {
    setFiles((previous) => {
      const next = [...previous]; const index = next.findIndex((item) => item.id === id);
      const item = next[index]; const other = next[index + direction];
      if (!item || !other) return previous;
      next[index] = other; next[index + direction] = item; return next;
    });
  }

  function addFiles(list: FileList | File[]) {
    const selected = Array.from(list);
    const accepted = selected.filter((file) => file.type.startsWith("image/") || file.type === "application/pdf");
    if (accepted.length !== selected.length) toast.info("Bitte wähle Bilder oder PDF-Dateien aus.");
    setFiles((previous) => [...previous, ...accepted.map((file) => ({ id: crypto.randomUUID(), file }))]);
  }

  const hasLetter = files.length > 0 || !!text.trim();
  const reviewSettings = <div className="form-settings mb-6 border-t-0 pt-0">
    <div><label className="field-label" htmlFor="arrival">Wann kam der Brief an?</label><div className="date-field"><CalendarDays size={19}/><Input id="arrival" type="date" value={arrival} onChange={(event) => setArrival(event.target.value)}/></div><p className="field-hint">Ankunftsdatum, nicht das Datum auf dem Brief.</p></div>
    <div><label className="field-label" htmlFor="language">In welcher Sprache?</label><Select value={translate ? language : "de"} onValueChange={(code) => { setTranslate(code !== "de"); if (code !== "de") setLanguage(getLanguage(code).code); }}><SelectTrigger id="language" className="language-select" aria-label="Zielsprache"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="de">Nur Leichtes Deutsch</SelectItem>{languages.map((item) => <SelectItem key={item.code} value={item.code}>{item.label} · {item.native}</SelectItem>)}</SelectContent></Select><p className="field-hint">Leichtes Deutsch ist immer dabei.</p></div>
  </div>;

  return <StartShell>
    <main id="hauptinhalt">
      <section className="home-intro" aria-labelledby="home-title">
        <div className="home-intro-copy">
          <h1 id="home-title">Was steht in deinem Brief?</h1>
          <p className="home-subtitle">Wir erklären Behördenbriefe in Leichtem Deutsch und in deiner Sprache – mit Fristen und nächsten Schritten.</p>
          <div className="home-privacy"><LockKeyhole size={20} aria-hidden="true"/><div><p>Du schwärzt persönliche Daten selbst, bevor etwas gesendet wird.</p><Link to="/datenschutz">Mehr zum Datenschutz<ArrowRight size={16} aria-hidden="true"/></Link></div></div>
        </div>
        <section className={`home-upload ${dragging ? "is-dragging" : ""} ${hasLetter ? "has-letter" : ""}`} aria-label="Brief hinzufügen" onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false); }} onDrop={(event) => { event.preventDefault(); setDragging(false); if (!busy) addFiles(event.dataTransfer.files); }}>
          <div className="home-upload-heading"><span><FileText size={26} aria-hidden="true"/></span><div><h2>Brief hinzufügen</h2><p>Bilder oder PDF, auch mehrere Seiten</p></div></div>
          <div className="home-upload-buttons">
            <Button disabled={busy} variant="upload" size="touch" className="home-file-button" onClick={() => uploadRef.current?.click()}><Upload aria-hidden="true"/> Datei hochladen</Button>
            <Button disabled={busy} variant="upload" size="touch" className="home-camera-button" onClick={() => cameraRef.current?.click()}><Camera aria-hidden="true"/><span className="home-mobile">Brief fotografieren</span><span className="home-desktop">Mit der Kamera fotografieren</span></Button>
          </div>
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden aria-label="Brief mit Kamera fotografieren" onChange={(event) => { if (event.target.files) addFiles(event.target.files); event.target.value = ""; }}/>
          <input ref={uploadRef} type="file" accept="image/*,application/pdf" multiple hidden aria-label="Bilder oder PDF auswählen" onChange={(event) => { if (event.target.files) addFiles(event.target.files); event.target.value = ""; }}/>
          <div className="home-text-toggle"><span className="home-desktop">oder Datei hierher ziehen ·</span><Button variant="link" onClick={() => setTextOpen(!textOpen)} aria-expanded={textOpen} aria-controls="letter-text"><Type size={16} aria-hidden="true"/>{textOpen ? "Textfeld schließen" : "Lieber Text einfügen"}</Button></div>
          <p className="home-disclaimer"><Info size={16} aria-hidden="true"/>Postkompass gibt Orientierung, keine Rechtsberatung.</p>
          {textOpen && <div className="home-text-entry" id="letter-text"><label className="field-label" htmlFor="text">Text aus dem Brief</label><Textarea disabled={busy} maxLength={requestConfig.maxTextCharacters} id="text" value={text} onChange={(event) => setText(event.target.value)} placeholder="Den Text des Briefes hier einfügen …"/></div>}
          {files.length > 0 && <div className="file-list" aria-live="polite">{files.map(({ id, file }, index) => <div className="file-row" key={id}><FilePreview file={file}/><div className="file-info"><strong>{index + 1}. {file.name}</strong><span>{Math.max(1, Math.round(file.size / 1024))} KB</span></div><div className="flex flex-wrap justify-end"><Button disabled={busy || index === 0} variant="ghost" size="icon" title="Nach oben" aria-label={`${file.name} nach oben`} onClick={() => reorder(id, -1)}><ArrowUp/></Button><Button disabled={busy || index === files.length - 1} variant="ghost" size="icon" title="Nach unten" aria-label={`${file.name} nach unten`} onClick={() => reorder(id, 1)}><ArrowDown/></Button><Button disabled={busy} variant="ghost" size="icon" title="Datei entfernen" aria-label={`${file.name} entfernen`} onClick={() => setFiles((previous) => previous.filter((item) => item.id !== id))}><X/></Button></div></div>)}</div>}
          {hasLetter && <Button disabled={busy} variant="action" size="touch" className="home-review-button" onClick={() => { void submit(); }}>{busy ? <LoaderCircle className="animate-spin"/> : <ShieldCheck/>}{busy ? "Brief wird vorbereitet …" : "Brief prüfen und schwärzen"}</Button>}
          {busy && <p className="mt-3 text-sm text-primary" role="status">{progress}</p>}
          {error && <p role="alert" className="mt-3 text-base leading-relaxed text-foreground">{error}</p>}
          {import.meta.env.DEV && <details className="home-development"><summary>Eingabeweg (Entwicklung)</summary><fieldset className="mt-2"><legend className="sr-only">Eingabeweg</legend><div className="flex flex-wrap gap-2">{(["image", "text"] as const).map((mode) => <Button key={mode} variant={inputMode === mode ? "soft" : "outline"} aria-pressed={inputMode === mode} disabled={busy || !!prepared} onClick={() => setInputMode(mode)}>{mode === "image" ? <Camera/> : <Type/>}{mode === "image" ? "Bild" : "Text (OCR)"}</Button>)}</div></fieldset></details>}
        </section>
      </section>
      <section className="home-how" id="so-funktionierts" aria-labelledby="home-how-title">
        <div className="home-section-inner">
          <h2 id="home-how-title">So funktioniert’s</h2>
          <ol className="home-how-steps">{[
            ["Brief hinzufügen", "Foto, PDF oder Text – auch mehrere Seiten."],
            ["Schwärzen und prüfen", "Namen und Nummern abdecken, Datum und Sprache wählen."],
            ["Einwilligen", "Erst nach deinem Ja wird gesendet."],
            ["Verstehen", "Was wichtig ist, was zu tun ist – und bis wann."],
          ].map(([title, description], index) => <li key={title}><span className="home-step-number" aria-hidden="true">{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
          <ul className="home-trust"><li><DatabaseZap size={18} aria-hidden="true"/>Keine Speicherung</li><li><UserX size={18} aria-hidden="true"/>Kein Konto</li><li><Languages size={18} aria-hidden="true"/>{languages.length} Sprachen</li></ul>
        </div>
      </section>
      <section className="home-origin" aria-labelledby="origin-title">
        <div className="home-section-inner"><h2 id="origin-title">Warum es Postkompass gibt</h2><div><p>Ich kam mit 15 als Geflüchtete aus Bosnien nach Deutschland. Heute dolmetsche ich nebenberuflich und oft ehrenamtlich für Familien – und sehe jeden Tag, wie viel an einem einzigen Brief hängen kann.</p><div className="home-origin-signature"><strong>Melisa Mustafovic-Brüstle</strong><Link to="/ueber-uns">Weiterlesen<ArrowRight size={17} aria-hidden="true"/></Link></div></div></div>
      </section>
    </main>
    {prepared && <LetterRedactor pages={prepared.pages} text={prepared.text} inputMode={inputMode} language={translate ? language : "de"} reviewSettings={reviewSettings} onCancel={() => setPrepared(null)} onSend={sendReviewed}/>}
  </StartShell>;
}
