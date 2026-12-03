"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Code, Globe2, Menu, X } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import { ownerInitials } from "@/lib/portfolio-brand";

const navigation = [
  { section: "projects", label: "nav.projects" },
  { section: "about", label: "nav.about" },
  { section: "stack", label: "nav.stack" },
  { section: "contact", label: "nav.contact" },
] as const;

type Section = (typeof navigation)[number]["section"];

const languages = [
  { value: "pt", name: "Português", lang: "pt-BR" },
  { value: "en", name: "English", lang: "en" },
] as const;

export function Navbar({ ownerName }: { ownerName?: string }) {
  const { t, locale, setLocale, isEn } = useLocale();
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollSection, setScrollSection] = useState<Section>();
  const languageDisclosure = useRef<HTMLDetailsElement>(null);
  const languageButton = useRef<HTMLElement>(null);
  const mobileButton = useRef<HTMLButtonElement>(null);
  const brandName = ownerName?.trim() || t("nav.brand");
  const navigationLabel = isEn ? "Main navigation" : "Navegação principal";
  const languageLabel = isEn ? "Language" : "Idioma";
  const currentSection = isHome ? scrollSection : pathname?.startsWith("/projects/") ? "projects" : undefined;

  useEffect(() => {
    if (!isHome || !ownerName) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const viewportBottom = window.scrollY + window.innerHeight;
      const atEnd = window.scrollY > 0 && viewportBottom >= document.documentElement.scrollHeight - 1;
      const readingLine = atEnd ? window.innerHeight : Math.min(window.innerHeight * 0.35, 300);
      let visibleSection: Section | undefined;

      for (const { section } of navigation) {
        const element = document.getElementById(section);
        if (element && element.getBoundingClientRect().top <= readingLine) visibleSection = section;
      }

      setScrollSection(visibleSection);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [isHome, ownerName]);

  useEffect(() => {
    function closeLanguageOnOutsidePress(event: PointerEvent) {
      const disclosure = languageDisclosure.current;
      if (disclosure?.open && event.target instanceof Node && !disclosure.contains(event.target)) {
        disclosure.open = false;
      }
    }

    document.addEventListener("pointerdown", closeLanguageOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeLanguageOnOutsidePress);
  }, []);

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-border bg-background text-[var(--muted)]"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;

        const disclosure = languageDisclosure.current;
        if (disclosure?.open) {
          disclosure.open = false;
          languageButton.current?.focus();
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          mobileButton.current?.focus();
        }
      }}
    >
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 md:grid md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:px-8">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-md font-semibold text-foreground md:justify-self-start"
        >
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-[var(--card)] text-sm font-bold tracking-tight">
            {ownerInitials(ownerName) || <Code className="size-4" />}
          </span>
          <span className="truncate text-[15px] tracking-tight sm:border-l sm:border-border sm:pl-3">{brandName}</span>
        </Link>

        {ownerName && (
          <nav aria-label={navigationLabel} className="hidden shrink-0 items-center gap-5 text-[15px] font-medium md:flex lg:gap-8">
            {navigation.map(({ section, label }) => (
              <Link
                key={section}
                href={`/#${section}`}
                aria-current={currentSection === section ? "location" : undefined}
                className="relative inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-foreground aria-[current=location]:text-[var(--primary)] aria-[current=location]:after:absolute aria-[current=location]:after:inset-x-0 aria-[current=location]:after:bottom-0 aria-[current=location]:after:h-0.5 aria-[current=location]:after:rounded-full aria-[current=location]:after:bg-[var(--primary)]"
              >
                {t(label)}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1 md:col-start-3 md:justify-self-end">
          <details
            ref={languageDisclosure}
            className="relative"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
          >
            <summary
              ref={languageButton}
              aria-label={`${languageLabel}: ${locale.toUpperCase()}`}
              className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md px-2.5 text-sm font-semibold transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden"
            >
              <Globe2 className="size-[1.125rem]" aria-hidden="true" />
              <span aria-hidden="true">{locale.toUpperCase()}</span>
            </summary>
            <div role="group" aria-label={languageLabel} className="absolute right-0 top-full z-10 mt-2 min-w-36 rounded-lg border border-border bg-[var(--card)] p-1.5 shadow-lg">
              {languages.map(({ value, name, lang }) => (
                <button
                  key={value}
                  type="button"
                  lang={lang}
                  aria-pressed={locale === value}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-2.5 text-left text-[15px] transition-colors hover:bg-[var(--surface-raised)] hover:text-foreground aria-pressed:font-semibold aria-pressed:text-foreground"
                  onClick={() => {
                    setLocale(value);
                    if (languageDisclosure.current) languageDisclosure.current.open = false;
                    languageButton.current?.focus();
                  }}
                >
                  {name}
                  {locale === value && <Check className="size-4" aria-hidden="true" />}
                </button>
              ))}
            </div>
          </details>

          {ownerName && (
            <button
              ref={mobileButton}
              type="button"
              aria-label={isEn ? "Navigation menu" : "Menu de navegação"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="grid size-11 place-items-center rounded-md transition-colors hover:text-foreground md:hidden"
            >
              {mobileMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>

      <nav
        id="mobile-navigation"
        aria-label={navigationLabel}
        hidden={!mobileMenuOpen}
        className="border-t border-border px-4 py-2 sm:px-6 md:hidden"
      >
        {navigation.map(({ section, label }) => (
          <Link
            key={section}
            href={`/#${section}`}
            aria-current={currentSection === section ? "location" : undefined}
            onClick={() => {
              setMobileMenuOpen(false);
              mobileButton.current?.focus();
            }}
            className="flex min-h-11 items-center rounded-md px-2 text-base font-medium transition-colors hover:bg-[var(--card)] hover:text-foreground aria-[current=location]:text-[var(--primary)] aria-[current=location]:underline aria-[current=location]:underline-offset-4"
          >
            {t(label)}
          </Link>
        ))}
      </nav>
    </header>
  );
}
