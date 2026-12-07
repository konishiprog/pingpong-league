import ja from "@/assets/i18n/ja.json";

export type TranslationKey = keyof typeof ja;

export function translate(key: TranslationKey, params?: Record<string, string | number>) {
  return ja[key].replace(/\{\{\s*(\w+)\s*\}\}/g, (_, name: string) => String(params?.[name] ?? ""));
}
