"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { en } from "./en";
import { hi, type Dict } from "./hi";

export type Lang = "hi" | "en";
export type { Dict };
export const DICTS: Record<Lang, Dict> = { hi, en };

type I18n = { lang: Lang; t: Dict; setLang: (l: Lang) => void };

const I18nContext = createContext<I18n>({ lang: "hi", t: hi, setLang: () => {} });

/** Language lives in React state only (default Hinglish). */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("hi");
  const value = useMemo(() => ({ lang, t: DICTS[lang], setLang }), [lang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
