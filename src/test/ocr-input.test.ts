import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { analysisInput, ocrConfig } from "@/config/analysis";
import { reviewedAnalysisInput, joinReviewedPages } from "@/lib/analysis-input";
import { preprocessPixels } from "@/lib/ocr-letter";

describe("Lokaler OCR-Weg", () => {
  it("behält Bilder als Standard bei", () => expect(analysisInput).toBe("image"));
  it("setzt den Warnschwellwert auf 70 Prozent", () => expect(ocrConfig.minConfidence).toBe(70));
  it("liefert alle Erkennungsdateien vom App-Ursprung aus", () => {
    for (const path of [ocrConfig.workerPath, ocrConfig.corePath, ocrConfig.langPath]) expect(new URL(path, "https://postkompass.test").origin).toBe("https://postkompass.test");
    for (const file of ["worker.min.js", "deu.traineddata.gz", "tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]) expect(existsSync(`public/ocr/${file}`)).toBe(true);
    expect(ocrConfig.cacheMethod).toBe("none");
    expect(ocrConfig.workerBlobURL).toBe(false);
    expect(ocrConfig.language).toBe("deu");
  });
  it("schließt Bilddaten aus dem Textversand aus", () => {
    const result = reviewedAnalysisInput("text", ["data:image/jpeg;base64,ORIGINAL"], "Geprüfter Text");
    expect(result).toEqual({ inputMode: "text", pages: [], text: "Geprüfter Text" });
    expect(JSON.stringify(result)).not.toContain("data:image");
    expect(reviewedAnalysisInput("image", ["Bild"], "Text").pages).toEqual(["Bild"]);
  });
  it("behält die Reihenfolge der Seiten im geprüften Text bei", () => {
    expect(joinReviewedPages(["Erste Seite", "Zweite Seite"])).toBe("--- Seite 1 ---\nErste Seite\n\n--- Seite 2 ---\nZweite Seite");
  });
  it("lässt geschwärzte Pixel auch nach der Vorverarbeitung schwarz", () => {
    const output = preprocessPixels(new Uint8ClampedArray([255,255,255,255, 0,0,0,255, 255,255,255,255]), 3, 1);
    expect(Array.from(output.slice(4, 8))).toEqual([0,0,0,255]);
    expect(output[0]).toBe(255);
  });
});