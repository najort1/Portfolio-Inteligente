"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { PersonaMode } from "@/lib/types";

interface PersonaContextType {
  persona: PersonaMode;
  setPersona: (mode: PersonaMode) => void;
  togglePersona: () => void;
  isBusiness: boolean;
  isTechnical: boolean;
}

const PersonaContext = createContext<PersonaContextType | undefined>(undefined);

const STORAGE_KEY = "portfolio_preferred_persona";

export function PersonaProvider({ children }: { children: React.ReactNode }) {
  const [persona, setPersonaState] = useState<PersonaMode>("business");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "business" || saved === "technical") {
      setPersonaState(saved);
    }
  }, []);

  const setPersona = (mode: PersonaMode) => {
    setPersonaState(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, mode);
    }
  };

  const togglePersona = () => {
    const nextMode: PersonaMode = persona === "business" ? "technical" : "business";
    setPersona(nextMode);
  };

  return (
    <PersonaContext.Provider
      value={{
        persona: mounted ? persona : "business",
        setPersona,
        togglePersona,
        isBusiness: (mounted ? persona : "business") === "business",
        isTechnical: (mounted ? persona : "business") === "technical",
      }}
    >
      {children}
    </PersonaContext.Provider>
  );
}

export function usePersona(): PersonaContextType {
  const context = useContext(PersonaContext);
  if (!context) {
    throw new Error("usePersona deve ser utilizado dentro de um PersonaProvider");
  }
  return context;
}
