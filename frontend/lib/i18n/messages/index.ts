// Diccionarios por área. Cada archivo exporta { es, en } y `en` está tipado como `typeof es`,
// así TypeScript avisa si falta una traducción.

import type { Locale } from "@/lib/i18n/locale";
import { common } from "./common";
import { app } from "./app";
import { pages } from "./pages";
import { account } from "./account";
import { marketing } from "./marketing";
import { trading } from "./trading";
import { about } from "./about";
import { simulador } from "./simulador";

const parts = [common, app, pages, account, marketing, trading, about, simulador] as const;

type Merge<T extends readonly { es: object }[]> = T extends readonly [infer H extends { es: object }, ...infer R extends { es: object }[]] ? H["es"] & Merge<R> : unknown;

export type Dictionary = Merge<typeof parts>;

const build = (locale: Locale) => Object.assign({}, ...parts.map((p) => p[locale])) as Dictionary;

const dictionaries: Record<Locale, Dictionary> = { es: build("es"), en: build("en") };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
