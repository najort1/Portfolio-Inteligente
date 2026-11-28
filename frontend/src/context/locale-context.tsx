"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { LocaleMode } from "@/lib/types";
import { DICTIONARY, DictionaryKey, localized as localizedHelper } from "@/lib/i18n";

interface LocaleContextType {
  locale: LocaleMode;
  setLocale: (l: LocaleMode) => void;
  toggleLocale: () => void;
  t: (key: DictionaryKey) => string;
  localized: (
    base?: string | null,
    translations?: Record<string, any> | null,
    field?: string
  ) => string;
  isEn: boolean;
  isPt: boolean;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

const STORAGE_KEY = "portfolio_preferred_locale";

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleMode>("pt");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "pt" || saved === "en") {
      setLocaleState(saved);
    }
  }, []);

  const setLocale = (newLocale: LocaleMode) => {
    setLocaleState(newLocale);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, newLocale);
    }
  };

  const toggleLocale = () => {
    const nextLocale: LocaleMode = locale === "pt" ? "en" : "pt";
    setLocale(nextLocale);
  };

  const effectiveLocale: LocaleMode = mounted ? locale : "pt";
  useEffect(() => {
    document.documentElement.lang = effectiveLocale === "pt" ? "pt-BR" : "en";
  }, [effectiveLocale]);

  const t = (key: DictionaryKey): string => {
    const dict = DICTIONARY[effectiveLocale] || DICTIONARY.pt;
    return dict[key] || DICTIONARY.pt[key] || key;
  };

  const localized = (
    base?: string | null,
    translations?: Record<string, any> | null,
    field?: string
  ): string => {
    if (!field) return base || "";
    return localizedHelper(base, translations, field, effectiveLocale);
  };

  return (
    <LocaleContext.Provider
      value={{
        locale: effectiveLocale,
        setLocale,
        toggleLocale,
        t,
        localized,
        isEn: effectiveLocale === "en",
        isPt: effectiveLocale === "pt",
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextType {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale deve ser utilizado dentro de um LocaleProvider");
  }
  return context;
}
