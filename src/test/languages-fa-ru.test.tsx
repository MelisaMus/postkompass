import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getLanguage, languageDir, languages } from "@/config/languages";
import { targetLanguageSchema } from "@/lib/language-schema";
import { BidiText } from "@/components/bidi-text";
import { isolatePlainText } from "@/lib/bidi";

describe("Persisch und Russisch", () => {
  it("stehen in der Konfiguration, Persisch mit rtl", () => {
    expect(languages).toHaveLength(13);
    expect(getLanguage("fa")).toMatchObject({ label: "Persisch (Farsi/Dari)", native: "فارسی", dir: "rtl", speech: "fa-IR" });
    expect(getLanguage("ru")).toMatchObject({ label: "Russisch", native: "Русский", dir: "ltr", speech: "ru-RU" });
    expect(languageDir("fa")).toBe("rtl");
    expect(languageDir("ru")).toBe("ltr");
  });

  it("werden vom Übersetzungsschema akzeptiert", () => {
    expect(targetLanguageSchema.safeParse("fa").success).toBe(true);
    expect(targetLanguageSchema.safeParse("ru").success).toBe(true);
    expect(targetLanguageSchema.safeParse("xx").success).toBe(false);
  });

  it("setzt in RTL Datum, Betrag, Uhrzeit und deutschen Begriff in <bdi>", () => {
    const { container } = render(<p dir="rtl" lang="fa"><BidiText language="fa" text="تا 15.12.2026 مبلغ 2.460,00 € را بپرداز، ساعت 09:30 (Widerspruch)"/></p>);
    const isolated = [...container.querySelectorAll("bdi")].map((node) => node.textContent);
    expect(isolated).toEqual(["15.12.2026", "2.460,00 €", "09:30", "(Widerspruch)"]);
  });

  it("isoliert nichts in LTR-Sprachen", () => {
    const { container } = render(<p><BidiText language="ru" text="До 15.12.2026"/></p>);
    expect(container.querySelectorAll("bdi")).toHaveLength(0);
  });

  it("isoliert beim Kopieren mit Unicode-Markierungen", () => {
    expect(isolatePlainText("مبلغ 2.460,00 €")).toBe("مبلغ \u20682.460,00 €\u2069");
  });
});
