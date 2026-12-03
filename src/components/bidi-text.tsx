import { languageDir } from "@/config/languages";
import { bidiSegments } from "@/lib/bidi";

/** Renders translated text; in RTL languages German terms, dates, amounts and times sit in <bdi>. */
export function BidiText({ text, language }: { text: string; language: string }) {
  if (languageDir(language) !== "rtl") return <>{text}</>;
  return <>{bidiSegments(text).map((segment, index) => segment.isolate ? <bdi key={index}>{segment.text}</bdi> : <span key={index}>{segment.text}</span>)}</>;
}
