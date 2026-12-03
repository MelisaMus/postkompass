import { useEffect, useState, type ReactNode } from "react";
import { Volume2, Square, LoaderCircle, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getLanguage, languageDir, type LanguageCode } from "@/config/languages";
import { BidiText } from "./bidi-text";

export function ResultCard({ title, icon: Icon, children, language, germanText, translatedText, className = "", translating = false, showTranslation = true }: {
  title: string; icon: LucideIcon; children: ReactNode; language: LanguageCode; germanText: string; translatedText: string; className?: string; translating?: boolean; showTranslation?: boolean;
}) {
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [hasVoice, setHasVoice] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const primary = getLanguage(language).speech.split("-")[0]!.toLowerCase();
    const check = () => setHasVoice(window.speechSynthesis.getVoices().some((voice) => voice.lang.toLowerCase().replace("_", "-").split("-")[0] === primary));
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, [language]);
  useEffect(() => () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  const speak = (target: boolean) => {
    if (!("speechSynthesis" in window)) { toast.info("Vorlesen wird von diesem Browser nicht unterstützt."); return; }
    const code = target ? language : "de";
    window.speechSynthesis.cancel();
    if (speaking === code) { setSpeaking(null); return; }
    const utterance = new SpeechSynthesisUtterance(target ? translatedText : germanText);
    utterance.lang = target ? getLanguage(language).speech : "de-DE";
    utterance.rate = 0.85;
    utterance.onend = () => setSpeaking(null);
    utterance.onerror = () => { setSpeaking(null); toast.info("Für diese Sprache ist möglicherweise keine Stimme verfügbar."); };
    setSpeaking(code);
    window.speechSynthesis.speak(utterance);
  };
  return <section className={`result-card ${className}`}>
    <div className="result-card-header"><span className="card-icon"><Icon size={23} strokeWidth={1.8}/></span><h2>{title}</h2></div>
    <div className="result-card-body">{children}</div>
    {translating && <p className="px-5 pb-4 text-sm text-muted-foreground flex items-center gap-2" role="status"><LoaderCircle size={15} className="animate-spin"/>Übersetzung wird geladen …</p>}
    <div className="card-speech">
      <Button variant="ghost" size="sm" onClick={() => speak(false)} aria-label={`${title} auf Deutsch vorlesen`} title="Auf Deutsch vorlesen">{speaking === "de" ? <Square/> : <Volume2/>} Deutsch</Button>
      {showTranslation && hasVoice && <Button disabled={translating || !translatedText.trim()} variant="ghost" size="sm" onClick={() => speak(true)} aria-label={`${title} auf ${getLanguage(language).label} vorlesen`} title={`Auf ${getLanguage(language).label} vorlesen`}>{speaking === language ? <Square/> : <Volume2/>} {getLanguage(language).native}</Button>}
    </div>
  </section>;
}

export function Bilingual({ de, target, language }: { de: string; target: string; language: LanguageCode }) {
  return <div className="bilingual"><p>{de}</p>{target && <p className="translation" lang={language} dir={languageDir(language)}><BidiText text={target} language={language}/></p>}</div>;
}