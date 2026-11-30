import { describe, expect, it } from "vitest";
import { findPersonalData, replacePersonalData } from "@/lib/pii";

describe("Lokale Vorschläge für persönliche Daten", () => {
  it.each([
    ["Frau Erika Beispiel", "[NAME]"],
    ["Herr Max Muster", "[NAME]"],
    ["geb. 02.03.1980", "[GEBURTSDATUM]"],
    ["geboren am 02.03.1980", "[GEBURTSDATUM]"],
    ["DE89 3704 0044 0532 0130 00", "[IBAN]"],
    ["Musterstraße 12", "[ANSCHRIFT]"],
    ["79106 Freiburg", "[ANSCHRIFT]"],
    ["Az. 123/456", "[AKTENZEICHEN]"],
    ["BG-Nr. 12345/6789", "[AKTENZEICHEN]"],
    ["Kundennummer: 123456", "[AKTENZEICHEN]"],
    ["Steuernummer: 123/456/789", "[AKTENZEICHEN]"],
    ["12345678901", "[AKTENZEICHEN]"],
    ["beispiel@example.test", "[KONTAKT]"],
    ["0761 1234567", "[KONTAKT]"],
  ])("markiert %s", (text, replacement) => {
    const found = findPersonalData(text);
    expect(found.length).toBeGreaterThan(0);
    expect(replacePersonalData(text, found)).toContain(replacement);
  });
  it("bewahrt Behörde, deren Briefkopfanschrift, Briefdatum, Frist und Betrag", () => {
    const text = "Jobcenter Freiburg\nMusterstraße 12\n79106 Freiburg\n\nBriefdatum: 30.11.2026\nBitte bis 15.12.2026 antworten.\nBetrag: 150,00 Euro.";
    expect(findPersonalData(text)).toEqual([]);
    expect(replacePersonalData(text, findPersonalData(text))).toBe(text);
  });
  it("ersetzt alle Vorschläge ohne Verschieben der übrigen Inhalte", () => {
    const text = "Frau Erika Beispiel\ngeb. 02.03.1980\nAz. 123/456\nBitte bis 15.12.2026 antworten. Betrag: 150,00 Euro.";
    expect(replacePersonalData(text, findPersonalData(text))).toBe("Frau [NAME]\ngeb. [GEBURTSDATUM]\nAz. [AKTENZEICHEN]\nBitte bis 15.12.2026 antworten. Betrag: 150,00 Euro.");
  });
});