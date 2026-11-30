import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { requestConfig } from "@/config/analysis";
import { languages } from "@/config/languages";
import type { Letter } from "./letter-schema";

async function requireTestMode() {
  const { testModeEnabled } = await import("./testbench.server");
  if (!testModeEnabled()) throw notFound();
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "no-store");
}

export const getTestbench = createServerFn({ method: "GET" }).handler(async () => {
  await requireTestMode();
  const { listModels } = await import("@lovable.dev/ai-gateway");
  const { testbenchConfig } = await import("@/config/testbench");
  try {
    const list = await listModels();
    return { models: list.data.filter((model) => model.supported_surfaces.includes(testbenchConfig.surface as never)).map((model) => model.id).sort(), error: "" };
  } catch { return { models: [] as string[], error: "Die Modellliste konnte nicht geladen werden." }; }
});

const runSchema = z.object({
  nr: z.number().int(), variante: z.enum(["Bild", "Text"]), modell: z.string().min(1).max(120),
  sprache: z.string().refine((code) => code === "de" || languages.some((language) => language.code === code)),
  pages: z.array(z.string().regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/).max(requestConfig.maxEncodedCharacters)).max(requestConfig.maxPages), today: z.string(),
});
export type TestRunResult = { jsonGueltig: boolean; versuche: number; dauer: number; fehler?: string; german?: Letter; target?: Letter };

export const runTestLetter = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => runSchema.parse(input))
  .handler(async ({ data }): Promise<TestRunResult> => {
    await requireTestMode();
    const { hasNoContentLogging, privacyBlockedMessage } = await import("./ai-privacy.server");
    if (!hasNoContentLogging(process.env["AI_CONTENT_LOGGING_DISABLED_VERIFIED"])) return { jsonGueltig: false, versuche: 0, dauer: 0, fehler: privacyBlockedMessage };
    const { testLetters, letterText } = await import("./testbench");
    const letter = testLetters.find((item) => item.nr === data.nr);
    if (!letter) throw notFound();
    // Nur Testbriefe: Text kommt immer aus testbriefe.json, nie vom Browser.
    if (data.variante === "Bild" && data.pages.length !== letter.seiten.length) return { jsonGueltig: false, versuche: 0, dauer: 0, fehler: "Briefbild fehlt." };
    const { analyze, translate, safeAiError } = await import("./letter-ai.server");
    let versuche = 0; const started = Date.now();
    const options = { model: data.modell, onAttempt: () => { versuche++; } };
    const seconds = () => (Date.now() - started) / 1000;
    let german: Letter;
    try {
      german = await analyze({ inputMode: data.variante === "Text" ? "text" : "image", pages: data.variante === "Text" ? [] : data.pages, text: data.variante === "Text" ? letterText(letter) : "", arrivalDate: letter.ankunftsdatum, today: data.today }, options);
    } catch (error) {
      return { jsonGueltig: false, versuche, dauer: seconds(), fehler: error instanceof Error && error.message === "invalid_letter_json" ? "Ungültiges JSON nach Wiederholung." : safeAiError(error, false) };
    }
    if (data.sprache === "de") return { jsonGueltig: true, versuche, dauer: seconds(), german };
    try {
      const target = await translate(german, data.sprache, options);
      return { jsonGueltig: true, versuche, dauer: seconds(), german, target };
    } catch (error) {
      return { jsonGueltig: false, versuche, dauer: seconds(), german, fehler: error instanceof Error && error.message === "invalid_letter_json" ? "Übersetzung: ungültiges JSON nach Wiederholung." : safeAiError(error, true) };
    }
  });
