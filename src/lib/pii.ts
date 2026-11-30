import { piiPatterns, piiProtectedLines } from "@/config/pii-patterns";

export type TextRange = { start: number; end: number };
export type PiiSuggestion = TextRange & { label: string; replacement: string };

export function findPersonalData(text: string): PiiSuggestion[] {
  const protectedRanges: TextRange[] = [];
  let offset = 0;
  let agencyAddress = false;
  for (const line of text.split("\n")) {
    const heading = piiProtectedLines.test(line);
    const adjacentAddress: boolean = agencyAddress && /^(?:\s*[\p{Lu}][\p{L} .’-]+(?:straße|strasse|weg|platz|allee)\s+\d|\s*\d{5}\s+|\s*(?:Tel\.|Telefon|E-Mail)\s*:)/u.test(line);
    if (heading || adjacentAddress) protectedRanges.push({ start: offset, end: offset + line.length });
    agencyAddress = heading || adjacentAddress;
    offset += line.length + 1;
  }
  const suggestions: PiiSuggestion[] = [];
  for (const rule of piiPatterns) {
    const regex = new RegExp(rule.source, "giu");
    for (const match of text.matchAll(regex)) {
      const part = "group" in rule ? match[rule.group] : match[0];
      if (!part) continue;
      const start = match.index + ("group" in rule ? match[0].lastIndexOf(part) : 0);
      const end = start + part.length;
      if (protectedRanges.some((range) => start < range.end && end > range.start)) continue;
      if (suggestions.some((range) => start < range.end && end > range.start)) continue;
      suggestions.push({ start, end, label: rule.label, replacement: rule.replacement });
    }
  }
  return suggestions.sort((a, b) => a.start - b.start);
}

export function replacePersonalData(text: string, suggestions: PiiSuggestion[]): string {
  return [...suggestions].sort((a, b) => b.start - a.start).reduce((value, item) => value.slice(0, item.start) + item.replacement + value.slice(item.end), text);
}