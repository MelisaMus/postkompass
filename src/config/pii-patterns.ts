// Suggestions only: context must always be reviewed by a person.
export const piiPatterns = [
  { label: "Name", replacement: "[NAME]", source: String.raw`\b(?:Herrn?|Frau)\s+([\p{Lu}][\p{L}'’-]+(?:[ \t]+[\p{Lu}][\p{L}'’-]+)?)`, group: 1 },
  { label: "Geburtsdatum", replacement: "[GEBURTSDATUM]", source: String.raw`\b(?:geb\.|geboren\s+am)\s*(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})`, group: 1 },
  { label: "IBAN", replacement: "[IBAN]", source: String.raw`\b[A-Z]{2}\d{2}(?:[ \t]?\d){11,30}\b` },
  { label: "Anschrift", replacement: "[ANSCHRIFT]", source: String.raw`\b\d{5}[ \t]+[\p{Lu}][\p{L}’-]+(?:[ \t]+(?:am|im|an der|in|bei)[ \t]+[\p{Lu}][\p{L}’-]+)?\b` },
  { label: "Anschrift", replacement: "[ANSCHRIFT]", source: String.raw`\b[\p{Lu}][\p{L}’-]*(?:straße|strasse|str\.|weg|platz|gasse|allee)[ \t]+\d{1,4}\s?[a-z]?\b` },
  { label: "Aktenzeichen", replacement: "[AKTENZEICHEN]", source: String.raw`\b(?:Az\.|Aktenzeichen|BG[ -]?(?:Nr\.?|Nummer)|Kunden(?:nummer|[ -]?Nr\.?)|Steuer(?:nummer|[ -]?ID))\s*:?\s*([\w./-]+)`, group: 1 },
  { label: "Steuer-ID", replacement: "[AKTENZEICHEN]", source: String.raw`\b\d{11}\b` },
  { label: "E-Mail", replacement: "[KONTAKT]", source: String.raw`\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b` },
  { label: "Telefon", replacement: "[KONTAKT]", source: String.raw`(?<!\w)(?:\+49[ \t(]*|\b0\d{2,5}[ \t)/-]*)(?:\d[ \t)/-]*){5,12}\b` },
] as const;

// Agency headings and explicitly labelled appointment locations are not suggestions.
export const piiProtectedLines = /(?:Jobcenter|Finanzamt|Jugendamt|Sozialamt|Bürgeramt|Ausländerbehörde|Landratsamt|Stadtverwaltung|Amtsgericht|Landgericht|Bundesagentur|Agentur für Arbeit|Krankenkasse|Terminort|Ort des Termins)/iu;