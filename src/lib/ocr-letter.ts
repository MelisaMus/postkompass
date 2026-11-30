import { ocrConfig } from "@/config/analysis";

export type OcrPage = { image: string; text: string; confidence: number; words: { text: string; confidence: number }[] };
export type OcrProgress = { page: number; total: number; progress: number };

// Pure pixel transform; black masks remain black. This never reconstructs covered pixels.
export function preprocessPixels(pixels: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < gray.length; i++) {
    gray[i] = ((pixels[i * 4] ?? 0) * 0.299 + (pixels[i * 4 + 1] ?? 0) * 0.587 + (pixels[i * 4 + 2] ?? 0) * 0.114 - 128) * 1.15 + 128;
  }
  const output = new Uint8ClampedArray(pixels.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    const center = gray[i] ?? 0;
    const value = center === 0 ? 0 : center * 1.4 - 0.1 * ((gray[y * width + Math.max(0, x - 1)] ?? center) + (gray[y * width + Math.min(width - 1, x + 1)] ?? center) + (gray[Math.max(0, y - 1) * width + x] ?? center) + (gray[Math.min(height - 1, y + 1) * width + x] ?? center));
    output[i * 4] = value; output[i * 4 + 1] = value; output[i * 4 + 2] = value; output[i * 4 + 3] = 255;
  }
  return output;
}

async function prepareOcrImage(source: string) {
  const image = await createImageBitmap(await (await fetch(source)).blob());
  try {
    const canvas = document.createElement("canvas");
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Die Texterkennung konnte nicht vorbereitet werden.");
    context.drawImage(image, 0, 0);
    const data = context.getImageData(0, 0, canvas.width, canvas.height);
    data.data.set(preprocessPixels(data.data, canvas.width, canvas.height));
    context.putImageData(data, 0, 0);
    return canvas;
  } finally { image.close(); }
}

export async function recognizeReviewedPages(pages: string[], onProgress: (progress: OcrProgress) => void, signal: AbortSignal): Promise<OcrPage[]> {
  // Loaded only from a browser event, never during SSR.
  const { createWorker, OEM } = await import("tesseract.js");
  signal.throwIfAborted();
  let page = 1;
  onProgress({ page, total: pages.length, progress: 0 });
  const worker = await createWorker(ocrConfig.language, OEM.LSTM_ONLY, {
    ...ocrConfig,
    workerPath: new URL(ocrConfig.workerPath, window.location.origin).href,
    corePath: new URL(ocrConfig.corePath, window.location.origin).href,
    langPath: new URL(ocrConfig.langPath, window.location.origin).href,
    logger: (message) => { if (!signal.aborted) onProgress({ page, total: pages.length, progress: message.status === "recognizing text" ? message.progress : 0 }); },
    errorHandler: () => { /* No document or recognition content is logged. */ },
  });
  const abort = () => { void worker.terminate(); };
  signal.addEventListener("abort", abort, { once: true });
  try {
    signal.throwIfAborted();
    const result: OcrPage[] = [];
    await worker.setParameters({ user_defined_dpi: "300" });
    for (const [index, image] of pages.entries()) {
      page = index + 1;
      signal.throwIfAborted();
      onProgress({ page, total: pages.length, progress: 0 });
      const prepared = await prepareOcrImage(image);
      const { data } = await worker.recognize(prepared, {}, { text: true, blocks: true });
      signal.throwIfAborted();
      result.push({ image, text: data.text, confidence: data.confidence, words: (data.blocks ?? []).flatMap((block) => block.paragraphs.flatMap((paragraph) => paragraph.lines.flatMap((line) => line.words.map((word) => ({ text: word.text, confidence: word.confidence }))))) });
      prepared.width = 0; prepared.height = 0;
    }
    return result;
  } catch {
    if (signal.aborted) throw new Error("Texterkennung abgebrochen.");
    throw new Error("Die Texterkennung konnte nicht abgeschlossen werden. Bitte erneut versuchen oder den Bildweg verwenden.");
  } finally {
    signal.removeEventListener("abort", abort);
    if (!signal.aborted) await worker.terminate();
  }
}