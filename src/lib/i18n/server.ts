import { cookies } from "next/headers";
import { createTranslator, LOCALE_COOKIE, parseLocale } from "./locale";

export async function getServerLocale() {
  const cookieStore = await cookies();
  return parseLocale(cookieStore.get(LOCALE_COOKIE)?.value);
}

export async function getServerTranslator() {
  return createTranslator(await getServerLocale());
}
