"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, Check, Copy, Github, Link2, Linkedin, Loader2, Mail, Send } from "lucide-react";
import type { SiteSettings } from "@/lib/types";
import { submitContact } from "@/lib/api-client";
import { useLocale } from "@/context/locale-context";

interface ContactSectionProps {
  settings: SiteSettings | null;
}

const fieldClass = "w-full rounded-md border border-slate-500 bg-[var(--background)] px-3.5 py-3 text-base text-[var(--foreground)] placeholder:text-[var(--muted)] focus-visible:border-[var(--primary)]";
const channelLink = "inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold text-[var(--foreground)] underline-offset-4 hover:text-[var(--primary)] hover:underline";

export function ContactSection({ settings }: ContactSectionProps) {
  const { t, localized, isEn } = useLocale();
  const availability = localized(settings?.availability_note, settings?.translations, "availability_note");
  const contactEmail = settings?.email?.trim();
  const hasSocialLinks = Boolean(settings?.github_url || settings?.linkedin_url);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCopyEmail = async () => {
    if (!contactEmail || !navigator.clipboard) return;

    try {
      await navigator.clipboard.writeText(contactEmail);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    const message = String(fields.get("message") ?? "").trim();
    const website = String(fields.get("website") ?? "").trim();

    setErrorMsg(null);
    setSuccessMsg(null);

    if (website) {
      setSuccessMsg(t("contact.success_msg"));
      return;
    }

    if (!name || !email || !message) {
      setErrorMsg(t("contact.error_msg"));
      return;
    }

    setSubmitting(true);
    const res = await submitContact({ name, email, message, website });
    setSubmitting(false);

    if (res.success) {
      form.reset();
      setSuccessMsg(t("contact.success_msg"));
    } else {
      setErrorMsg(res.error || t("contact.error_msg"));
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" className="grid scroll-mt-24 items-start gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
      <div className="min-w-0 space-y-5 sm:space-y-6">
        <header>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.13em] text-[var(--primary)]">{t("contact.title")}</p>
          <h2 id="contact-title" className="text-[1.75rem] font-bold leading-tight tracking-[-0.04em] text-[var(--foreground)] sm:text-[2rem]">
            {isEn ? "Let’s talk" : "Vamos conversar?"}
          </h2>
          {availability && <p className="mt-3 max-w-[43ch] text-base leading-relaxed text-[var(--muted)]">{availability}</p>}
        </header>

        {contactEmail && (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3.5">
            <Mail aria-hidden="true" className="mt-0.5 size-5 text-[var(--primary)]" />
            <div>
              <h3 className="text-base font-semibold text-[var(--foreground)]">{t("contact.direct_email_label")}</h3>
              <div className="flex flex-wrap items-center gap-x-3">
                <a href={`mailto:${contactEmail}`} className={`${channelLink} min-w-0 break-all`}>
                  {contactEmail}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm text-[var(--muted)] underline-offset-4 hover:text-[var(--primary)] hover:underline"
                >
                  {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
                  <span aria-live="polite">{t(copied ? "contact.email_copied" : "contact.copy_email_btn")}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {hasSocialLinks && (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3.5">
            <Link2 aria-hidden="true" className="mt-0.5 size-5 text-[var(--primary)]" />
            <div>
              <h3 className="text-base font-semibold text-[var(--foreground)]">{t("contact.social_profiles")}</h3>
              <div className="flex flex-wrap gap-x-5">
                {settings?.linkedin_url && (
                  <a href={settings.linkedin_url} target="_blank" rel="noopener noreferrer" className={channelLink}>
                    <Linkedin aria-hidden="true" className="h-4 w-4" />
                    LinkedIn
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                )}
                {settings?.github_url && (
                  <a href={settings.github_url} target="_blank" rel="noopener noreferrer" className={channelLink}>
                    <Github aria-hidden="true" className="h-4 w-4" />
                    GitHub
                    <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} aria-labelledby="contact-form-title" className="min-w-0 space-y-5 rounded-xl bg-[var(--card)] p-5 shadow-[inset_0_0_0_1px_var(--border)] sm:p-6 lg:p-7">
        <h3 id="contact-form-title" className="text-lg font-bold tracking-tight text-[var(--foreground)]">{t("contact.form_title")}</h3>

        <div hidden aria-hidden="true">
          <label htmlFor="website-field">Website</label>
          <input id="website-field" type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="contact-name" className="block text-sm font-medium text-[var(--foreground)]">
              {t("contact.name_label")}
            </label>
            <input id="contact-name" name="name" type="text" autoComplete="name" required placeholder={t("contact.name_placeholder")} className={fieldClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="contact-email" className="block text-sm font-medium text-[var(--foreground)]">
              {t("contact.email_label")}
            </label>
            <input id="contact-email" name="email" type="email" autoComplete="email" required placeholder={t("contact.email_placeholder")} className={fieldClass} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contact-message" className="block text-sm font-medium text-[var(--foreground)]">
            {t("contact.message_label")}
          </label>
          <textarea id="contact-message" name="message" rows={4} required placeholder={t("contact.message_placeholder")} className={`${fieldClass} block resize-y`} />
        </div>

        {successMsg && <p role="status" className="text-sm text-emerald-300">{successMsg}</p>}
        {errorMsg && <p role="alert" className="text-sm text-rose-300">{errorMsg}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[var(--primary)] px-4 text-[0.9375rem] font-bold text-[var(--primary-foreground)] hover:brightness-110 disabled:bg-slate-700 disabled:text-slate-200"
        >
          {submitting ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <Send aria-hidden="true" className="h-4 w-4" />}
          {t(submitting ? "contact.submitting" : "contact.submit_btn")}
        </button>
      </form>
    </section>
  );
}
