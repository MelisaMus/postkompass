import { useRef, useState } from "react";
import { Check, LoaderCircle, ShieldCheck, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { LetterConsent, type ConsentOwner } from "./letter-consent";
import type { LanguageCode } from "@/config/languages";
import { ocrConfig, requestConfig } from "@/config/analysis";
import type { OcrPage } from "@/lib/ocr-letter";
import { findPersonalData, replacePersonalData } from "@/lib/pii";
import { joinReviewedPages } from "@/lib/analysis-input";
import { LetterProgress } from "./letter-progress";

function MarkedText({ text, page }: { text: string; page: OcrPage }) {
  const ranges = findPersonalData(text).map((item) => ({ ...item, kind: "pii" }));
  for (const word of page.words.filter((item) => item.confidence < ocrConfig.minConfidence)) {
    if (!word.text.trim()) continue;
    let start = text.indexOf(word.text);
    while (start >= 0) {
      const end = start + word.text.length;
      if (!ranges.some((item) => start < item.end && end > item.start)) ranges.push({ start, end, kind: "uncertain", label: "Unsicher erkannt", replacement: "" });
      start = text.indexOf(word.text, end);
    }
  }
  ranges.sort((a, b) => a.start - b.start);
  let cursor = 0;
  const parts = ranges.flatMap((item) => {
    const prefix = text.slice(cursor, item.start); cursor = item.end;
    return [prefix, <mark key={`${item.start}-${item.end}`} className={item.kind === "pii" ? "ocr-personal" : "ocr-uncertain"}>{text.slice(item.start, item.end)}</mark>];
  });
  return <>{parts}{text.slice(cursor)}{"\n"}</>;
}

export function OcrTextReview({ pages, extraText, language, onBack, onCancel, onSend }: {
  pages: OcrPage[]; extraText: string; language: LanguageCode | "de";
  onBack: () => void; onCancel: () => void; onSend: (pages: string[], text: string) => Promise<void>;
}) {
  const entries: OcrPage[] = extraText.trim() ? [...pages, { image: "", text: extraText, confidence: 100, words: [] }] : pages;
  const [texts, setTexts] = useState(() => entries.map((item) => item.text));
  const [reviewed, setReviewed] = useState<number[]>([]);
  const [owner, setOwner] = useState<ConsentOwner>("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);
  const complete = texts.length > 0 && texts.every((_, index) => reviewed.includes(index)) && texts.some((value) => value.trim());
  const combinedText = joinReviewedPages(texts);
  const tooLong = combinedText.length > requestConfig.maxTextCharacters;
  const canSend = complete && owner !== "" && accepted && !busy && !sent && !tooLong;

  function edit(index: number, value: string) {
    setTexts((previous) => previous.map((item, i) => i === index ? value : item));
    setReviewed((previous) => previous.filter((i) => i !== index));
    setAccepted(false);
  }
  async function send() {
    if (!canSend || sending.current) return;
    sending.current = true; setBusy(true); setError("");
    try {
      await onSend([], combinedText);
      setOwner(""); setAccepted(false); setSent(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Der Text konnte nicht gesendet werden.");
    } finally { setBusy(false); sending.current = false; }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
    <DialogContent className="redactor-dialog ocr-dialog" onInteractOutside={(event) => event.preventDefault()} onEscapeKeyDown={(event) => { if (busy) event.preventDefault(); }}>
      <header className="redactor-header">
        <LetterProgress current={complete ? 3 : 2}/>
        <DialogTitle className="text-xl">Erkannten Text prüfen</DialogTitle>
        <DialogDescription className="mt-2 text-base">Noch nichts gesendet. Nur der geprüfte Text wird an die KI gesendet, keine Bilder.</DialogDescription>
      </header>
      <div className="redactor-body">
        <p className="redactor-note">Gelb: unsicher erkannt. Rot: mögliche persönliche Daten. Die Vorschläge können unvollständig sein. Bitte Namen, Datum, Fristen und Beträge selbst prüfen.</p>
        {entries.map((entry, index) => {
          const text = texts[index] ?? "";
          const suggestions = findPersonalData(text);
          return <section key={index} className="ocr-review-page" aria-label={`Textprüfung Seite ${index + 1}`}>
            <h2 className="text-lg font-semibold">{entry.image ? `Seite ${index + 1}` : "Eingefügter Text"}</h2>
            {entry.confidence < ocrConfig.minConfidence && <p className="ocr-quality" role="status">Das Foto ist schwer lesbar. Bitte schärferes Foto machen oder Text prüfen.</p>}
            <p className="text-sm text-muted-foreground mb-3">Erkennungssicherheit: {Math.round(entry.confidence)} %</p>
            <div className="ocr-comparison">
              {entry.image && <img src={entry.image} alt={`Geschwärzte Seite ${index + 1}`}/>}
              <div className="min-w-0">
                <label htmlFor={`ocr-text-${index}`} className="field-label">{`Erkannter Text – Seite ${index + 1}`}</label>
                <div className="ocr-editor">
                  <div className="ocr-highlights" aria-hidden="true"><MarkedText text={text} page={entry}/></div>
                  <textarea id={`ocr-text-${index}`} disabled={busy || sent} value={text} spellCheck={false} maxLength={requestConfig.maxTextCharacters} onChange={(event) => edit(index, event.target.value)} onScroll={(event) => {
                    const overlay = event.currentTarget.previousElementSibling;
                    if (overlay) overlay.scrollTop = event.currentTarget.scrollTop;
                  }}/>
                </div>
                {suggestions.length > 0 && <div className="ocr-suggestions">
                  <Button variant="outline" disabled={busy || sent} onClick={() => edit(index, replacePersonalData(text, suggestions))}>Alle Vorschläge ersetzen</Button>
                  <ul>{suggestions.map((item) => <li key={`${item.start}-${item.end}`}><span><strong>{item.label}:</strong> {text.slice(item.start, item.end)}</span><Button variant="ghost" disabled={busy || sent} aria-label={`${item.label} ersetzen: ${text.slice(item.start, item.end)}`} onClick={() => edit(index, replacePersonalData(text, [item]))}>Ersetzen</Button></li>)}</ul>
                </div>}
                <Button variant={reviewed.includes(index) ? "soft" : "outline"} className="mt-3" disabled={busy || sent} onClick={() => setReviewed((previous) => [...new Set([...previous, index])])}><Check/>{reviewed.includes(index) ? "Text geprüft" : `Text von Seite ${index + 1} geprüft`}</Button>
              </div>
            </div>
          </section>;
        })}
        {complete && !sent && <LetterConsent owner={owner} accepted={accepted} language={language} disabled={busy} onOwnerChange={(next) => { setOwner(next); setAccepted(false); }} onAcceptedChange={setAccepted}/>}
        {error && <p role="alert" className="text-destructive mt-3">{error}</p>}
        {tooLong && <p role="alert">Der Text ist zu lang. Bitte weniger Seiten auswählen oder den Text kürzen.</p>}
      </div>
      <footer className="redactor-footer">
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={onCancel}>Abbrechen</Button><Button variant="ghost" disabled={busy} onClick={onBack}><ArrowLeft/>Zurück zum Schwärzen</Button><span className="text-sm text-muted-foreground self-center" aria-live="polite">{reviewed.length} / {entries.length} Texte geprüft</span></div>
        <Button variant="action" size="touch" disabled={!canSend} onClick={() => { void send(); }}>{busy ? <LoaderCircle className="animate-spin"/> : <ShieldCheck/>}{busy ? "Text wird verarbeitet …" : "An die KI senden"}</Button>
      </footer>
    </DialogContent>
  </Dialog>;
}
