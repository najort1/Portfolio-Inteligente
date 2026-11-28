import React from "react";
import Link from "next/link";
import {
  getPublicCemetery,
  getPublicGraphData,
  getPublicProjects,
  getPublicReferences,
  getPublicSiteSettings,
} from "@/lib/api-client";
import { HomeClient } from "@/components/public/home-client";

// Ensure build succeeds even if backend is offline at build time
export const dynamic = "force-dynamic";

/**
 * Neutral state for an unconfigured publication.
 *
 * A fresh database has no owner identity yet. Instead of inventing a person, a
 * profession or demo content, the public page states that the portfolio is not
 * configured and points the real owner to /admin. No personal contact data is
 * requested or required here.
 */
function UnconfiguredSite({ unavailable }: { unavailable: boolean }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#07090e] text-[#f3f4f6] tech-grid-pattern">
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <section className="rounded-2xl bg-[#0d121f] border border-[#1f293d] p-8 sm:p-10 space-y-5 shadow-xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-300">
            {unavailable ? "API indisponível / API unavailable" : "Portfólio não configurado / Unconfigured portfolio"}
          </p>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {unavailable
              ? "Não foi possível carregar os dados públicos"
              : "Este portfólio ainda não foi configurado"}
          </h1>

          <p className="text-sm text-slate-300 leading-relaxed">
            {unavailable
              ? "O serviço de conteúdo está indisponível no momento. Nenhum dado pessoal é exibido enquanto não houver uma resposta válida da API."
              : "Não há nome nem título de proprietário publicados. Nada de identidade, profissão ou contato é exibido até que o proprietário real preencha essas informações no painel administrativo."}
          </p>

          <p className="text-xs text-slate-400 leading-relaxed">
            {unavailable
              ? "The content service is currently unavailable. No personal data is shown without a valid API response."
              : "No owner name or title is published yet. No identity, profession or contact details are shown until the real owner configures them in the admin panel."}
          </p>

          <div className="pt-2">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              Abrir painel administrativo
            </Link>
          </div>

          <p className="text-[11px] font-mono text-slate-500 leading-relaxed pt-2 border-t border-[#1f293d]">
            Primeiro acesso: nome e título são os únicos campos obrigatórios. E-mail e currículo são opcionais e
            permanecem privados quando não preenchidos.
          </p>
        </section>
      </main>
    </div>
  );
}

export default async function HomePage() {
  const settings = await getPublicSiteSettings();

  const ownerName = settings?.owner_name?.trim();
  const ownerTitle = settings?.owner_title?.trim();

  // Fail closed on identity: an unconfigured or unreachable site never renders
  // fabricated owner names, titles, bios or fallback CV/contact data.
  if (!settings || !ownerName || !ownerTitle) {
    return <UnconfiguredSite unavailable={!settings} />;
  }

  const [projects, graphData, references] = await Promise.all([
    getPublicProjects("APPROVED"),
    getPublicGraphData(),
    getPublicReferences(),
  ]);

  return (
    <HomeClient
      settings={settings}
      projects={projects}
      graphData={graphData}
      references={references}
    />
  );
}
