import { imageConfig } from "@/config/analysis";
import { testbenchConfig } from "@/config/testbench";

/** Rendert einen Testbrief als A4-Briefbild (150 dpi), leicht grau wie ein Scan. */
export function renderLetterImage(text: string): string {
  const { width, height, fontPt } = testbenchConfig.image;
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas nicht verfügbar");
  context.fillStyle = "#ecebe7"; context.fillRect(0, 0, width, height);
  for (let index = 0; index < 1800; index++) { // leichtes Scan-Rauschen
    context.fillStyle = `rgba(90,90,90,${Math.random() * 0.08})`;
    context.fillRect(Math.random() * width, Math.random() * height, 2, 2);
  }
  const fontPx = Math.round((fontPt / 72) * 150);
  const lineHeight = Math.round(fontPx * 1.45);
  const margin = 150; const maxWidth = width - margin * 2;
  context.fillStyle = "#2b2b2b"; context.textBaseline = "top";
  let y = 140;
  text.split("\n").forEach((paragraph, index) => {
    const subject = /^Betreff:/i.test(paragraph);
    context.font = `${subject || index === 0 ? "bold " : ""}${fontPx}px Arial, sans-serif`;
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width > maxWidth && line) { context.fillText(line, margin, y); y += lineHeight; line = word; } else line = next;
    }
    context.fillText(line, margin, y); y += lineHeight;
  });
  return canvas.toDataURL("image/jpeg", imageConfig.jpegQuality);
}

/** Mehrseitige Briefe: ein Bild je Seite. */
export function renderPages(pages: string[]): string[] { return pages.map(renderLetterImage); }
