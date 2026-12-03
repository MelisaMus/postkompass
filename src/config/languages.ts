/** Zielsprachen. translationNote ergänzt die allgemeine Übersetzungsanweisung pro Sprache. */
export const languages = [
  { code: "ro", label: "Rumänisch", native: "Română", speech: "ro-RO", dir: "ltr", translationNote: "" },
  { code: "bg", label: "Bulgarisch", native: "Български", speech: "bg-BG", dir: "ltr", translationNote: "" },
  { code: "sr", label: "Serbisch", native: "Srpski", speech: "sr-RS", dir: "ltr", translationNote: "" },
  { code: "hr", label: "Kroatisch", native: "Hrvatski", speech: "hr-HR", dir: "ltr", translationNote: "" },
  { code: "bs", label: "Bosnisch", native: "Bosanski", speech: "bs-BA", dir: "ltr", translationNote: "" },
  { code: "mk", label: "Mazedonisch", native: "Македонски", speech: "mk-MK", dir: "ltr", translationNote: "" },
  { code: "sq", label: "Albanisch", native: "Shqip", speech: "sq-AL", dir: "ltr", translationNote: "" },
  { code: "tr", label: "Türkisch", native: "Türkçe", speech: "tr-TR", dir: "ltr", translationNote: "" },
  { code: "ar", label: "Arabisch", native: "العربية", speech: "ar-SA", dir: "rtl", translationNote: "" },
  { code: "fa", label: "Persisch (Farsi/Dari)", native: "فارسی", speech: "fa-IR", dir: "rtl", translationNote: "Schreibe allgemein verständliches Schriftpersisch, das auch Dari-Sprechende aus Afghanistan gut verstehen. Keine iranischen Redewendungen und keine Umgangssprache." },
  { code: "ru", label: "Russisch", native: "Русский", speech: "ru-RU", dir: "ltr", translationNote: "Schreibe neutrales, einfaches Russisch." },
  { code: "uk", label: "Ukrainisch", native: "Українська", speech: "uk-UA", dir: "ltr", translationNote: "" },
  { code: "en", label: "Englisch", native: "English", speech: "en-GB", dir: "ltr", translationNote: "" },
] as const;

export type LanguageCode = (typeof languages)[number]["code"];
export type TextDirection = "ltr" | "rtl";
export function getLanguage(code: unknown) {
  return languages.find((language) => language.code === code) ?? languages[0];
}
export function isTargetLanguage(code: unknown): code is LanguageCode {
  return languages.some((language) => language.code === code);
}
export function languageDir(code: unknown): TextDirection {
  return languages.find((language) => language.code === code)?.dir ?? "ltr";
}
