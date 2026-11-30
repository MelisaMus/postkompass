import type { AnalysisInput } from "@/config/analysis";

export function reviewedAnalysisInput(mode: AnalysisInput, pages: string[], text: string) {
  return { inputMode: mode, pages: mode === "text" ? [] : pages, text: text.trim() };
}

export function joinReviewedPages(texts: string[]): string {
  return texts.map((text, index) => `--- Seite ${index + 1} ---\n${text.trim()}`).join("\n\n");
}