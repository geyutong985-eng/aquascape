import { englishMessages } from "./messages";

export type Locale = "zh-CN" | "en";
export const LOCALE_COOKIE = "finscape-locale";
export const DEFAULT_LOCALE: Locale = "zh-CN";

export function parseLocale(value?: string): Locale {
  return value === "en" ? "en" : DEFAULT_LOCALE;
}

type Interpolations = Record<string, string | number>;
export type Translator = (message: string, values?: Interpolations) => string;

export function createTranslator(locale: Locale): Translator {
  return (message, values) => {
    const localized = locale === "en" && Object.hasOwn(englishMessages, message)
      ? englishMessages[message]
      : message;
    if (!values) return localized;
    return localized.replace(/\{(\w+)\}/g, (placeholder, key: string) => (
      Object.hasOwn(values, key) ? String(values[key]) : placeholder
    ));
  };
}
