import { z } from "zod";
import { isTargetLanguage } from "@/config/languages";

export const targetLanguageSchema = z.string().refine((code) => isTargetLanguage(code));
