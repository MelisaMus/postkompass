/** Splits right-to-left text so German terms, dates, amounts and times can be isolated (<bdi> or Unicode isolates). */
const latin = "A-Za-zÄÖÜäöüßéÉ";
const isolatePattern = new RegExp([
  `\\([^()]*[${latin}0-9][^()]*\\)`,
  `\\d{4}-\\d{2}-\\d{2}`,
  `\\d{1,2}\\.\\s?(?:\\d{1,2}\\.|[${latin}]+)\\s?\\d{2,4}`,
  `(?:€\\s?)?\\d{1,3}(?:\\.\\d{3})*(?:,\\d{1,2})?\\s?(?:€|EUR|Euro)`,
  `€\\s?\\d{1,3}(?:\\.\\d{3})*(?:,\\d{1,2})?`,
  `\\d{1,2}:\\d{2}(?:\\s?Uhr)?`,
  `§+\\s?\\d+[a-z]?`,
  `[${latin}][${latin}0-9\\-]*(?:[ .\\-/]+[${latin}0-9][${latin}0-9\\-]*)*`,
].join("|"), "g");

export type BidiSegment = { text: string; isolate: boolean };
export function bidiSegments(text: string): BidiSegment[] {
  const segments: BidiSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(isolatePattern)) {
    const index = match.index;
    if (index > last) segments.push({ text: text.slice(last, index), isolate: false });
    segments.push({ text: match[0], isolate: true });
    last = index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), isolate: false });
  return segments;
}

/** Plain-text variant for copying: wraps isolated parts in FSI…PDI. */
export function isolatePlainText(text: string): string {
  return bidiSegments(text).map((segment) => segment.isolate ? `\u2068${segment.text}\u2069` : segment.text).join("");
}
