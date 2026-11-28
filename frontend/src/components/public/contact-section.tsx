"use client";

import React, { useState } from "react";
import { SiteSettings } from "@/lib/types";
import { submitContact } from "@/lib/api-client";
import { useLocale } from "@/context/locale-context";
import { Reveal } from "@/components/ui/reveal";
import {
  Check,
  Copy,
  ExternalLink,
  Github,
  Linkedin,
  Mail,
  MessageSquare,
  Send,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";

interface ContactSectionProps {
  settings: SiteSettings | null;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const { t } = useLocale();

  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot field

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // No fabricated address: when the owner has not published an e-mail, the direct
  // channel is hidden and only the contact form remains available.
  const contactEmail = settings?.email?.trim() || null;

  const handleCopyEmail = async () => {
    if (!contactEmail) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(contactEmail);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Fallback
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Client-side honeypot check (anti-bot)
    if (website && website.trim() !== "") {
      // Silent discard for bots
      setSuccessMsg(t("contact.success_msg"));
      return;
    }

    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg(t("contact.error_msg"));
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const res = await submitContact({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      website: website,
    });

    setSubmitting(false);

    if (res.success) {
      setSuccessMsg(t("contact.success_msg"));
      setName("");
      setEmail("");
      setMessage("");
    } else {
      setErrorMsg(res.error || t("contact.error_msg"));
    }
  };

  return (
    <section id="contact" className="scroll-mt-24 space-y-10">
      <Reveal direction="up" delay={50}>
        <div className="border-b border-[#1f293d] pb-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            {t("contact.title")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-3xl leading-relaxed">
            {t("contact.subtitle")}
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Direct channels & Quick Copy */}
        <div className="lg:col-span-5 flex flex-col justify-between h-full gap-6">
          {contactEmail && (
            <Reveal direction="up" delay={100}>
              <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-7 space-y-5 shadow-xl">
                <div className="flex items-center gap-2.5 text-sky-400 pb-2 border-b border-[#1f293d]">
                  <Mail className="w-5 h-5" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    {t("contact.direct_email_label")}
                  </h3>
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-[#07090e] border border-slate-800 flex items-center justify-between gap-3">
                    <span className="font-mono text-xs sm:text-sm text-sky-300 truncate select-all">
                      {contactEmail}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-slate-200 transition-colors shrink-0 shadow-sm"
                      title={t("contact.copy_email_btn")}
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-400 font-bold">{t("contact.email_copied")}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                          <span>{t("contact.copy_email_btn")}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {settings?.availability_note && (
                    <p className="text-xs font-mono text-slate-400 flex items-center gap-1.5 pt-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>{settings.availability_note}</span>
                    </p>
                  )}
                </div>
              </div>
            </Reveal>
          )}

          {/* Social Profiles */}
          <Reveal direction="up" delay={150}>
            <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 space-y-4 shadow-xl">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                {t("contact.social_profiles")}
              </h4>

              <div className="space-y-2.5">
                {settings?.linkedin_url && (
                  <a
                    href={settings.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-3 rounded-xl bg-[#07090e] hover:bg-slate-800/80 border border-slate-800/80 hover:border-sky-500/40 text-slate-200 hover:text-white transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-sky-950/60 border border-sky-800 text-sky-400">
                        <Linkedin className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold">LinkedIn Profile</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400 transition-colors" />
                  </a>
                )}

                {settings?.github_url && (
                  <a
                    href={settings.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-3 rounded-xl bg-[#07090e] hover:bg-slate-800/80 border border-slate-800/80 hover:border-slate-600 text-slate-200 hover:text-white transition-all group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300">
                        <Github className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-semibold">GitHub Profile</span>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition-colors" />
                  </a>
                )}
              </div>
            </div>
          </Reveal>
        </div>

        {/* Right Column: Direct Contact Form */}
        <div className="lg:col-span-7 h-full">
          <Reveal direction="up" delay={150} className="h-full">
            <div className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-6 sm:p-8 space-y-6 shadow-xl h-full flex flex-col justify-between">
              <div className="flex items-center gap-2.5 pb-2 border-b border-[#1f293d]">
                <MessageSquare className="w-5 h-5 text-sky-400" />
                <h3 className="text-base font-bold text-white tracking-tight">
                  {t("contact.form_title")}
                </h3>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 flex flex-col justify-between flex-1">
                {/* Honeypot field (hidden from humans, traps automated spam bots) */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website-field">Website</label>
                  <input
                    id="website-field"
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      {t("contact.name_label")}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t("contact.name_placeholder")}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090e] border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 block">
                      {t("contact.email_label")}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t("contact.email_placeholder")}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090e] border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 flex flex-col flex-1">
                  <label className="text-xs font-semibold text-slate-300 block">
                    {t("contact.message_label")}
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={t("contact.message_placeholder")}
                    className="w-full flex-1 min-h-[96px] px-3.5 py-2.5 rounded-xl bg-[#07090e] border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors resize-none leading-relaxed"
                  />
                </div>

                {successMsg && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-800 text-white font-semibold text-xs shadow-lg shadow-sky-600/20 transition-all hover:scale-105"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{submitting ? t("contact.submitting") : t("contact.submit_btn")}</span>
                  </button>
                </div>
              </form>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
