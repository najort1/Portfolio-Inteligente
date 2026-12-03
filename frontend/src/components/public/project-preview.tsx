"use client";

import { useState, type ReactNode } from "react";
import {
  ArrowDown, ArrowDownLeft, ArrowRight, ArrowUpRight, AudioLines, Bot, BriefcaseBusiness,
  ChartNoAxesColumnIncreasing, CircleCheck, Code2, CreditCard, GitBranch, List, MapPin,
  Layers3, MessageCircle, Search, Terminal,
} from "lucide-react";
import { useLocale } from "@/context/locale-context";
import { projectDisplayName } from "@/lib/project-display-name";
import type { ProductPreviewKind, ProjectPublic } from "@/lib/types";
import { GeneratedProjectPreview, isUsableProductPreview, productPreviewIcons } from "./generated-project-preview";
import styles from "./project-preview.module.css";

type Variant = "card" | "hero";

function PreviewFrame({
  variant,
  project,
  evidence,
  icon,
  generatedKind,
  children,
}: {
  variant: Variant;
  project: string;
  evidence: string;
  icon: ReactNode;
  generatedKind?: ProductPreviewKind;
  children: ReactNode;
}) {
  return (
    <figure
      className={styles.frame}
      data-preview={project}
      data-preview-variant={variant}
      data-generated-preview={generatedKind}
      aria-label={`${project} · ${evidence}`}
    >
      <figcaption className={styles.caption}>
        <span className={styles.captionName}>{icon}{project}</span>
        <span className={styles.evidence}>{evidence}</span>
      </figcaption>
      {children}
    </figure>
  );
}

// The list and the branch are based on the example flow.tmb in TooManyBots_Interpreter.
function FlowPreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  type Choice = "pizza" | "apple";
  const [choice, setChoice] = useState<Choice | null>(null);
  const hero = variant === "hero";
  const choices: { key: Choice; label: string; value: string; result: string }[] = [
    { key: "pizza", label: "Pizza", value: "pizza", result: isEn ? "Choose a pizza topping" : "Escolha um sabor de pizza" },
    { key: "apple", label: isEn ? "Apple" : "Maçã", value: "maca", result: isEn ? "Continue to the next step" : "Avançar para a próxima etapa" },
  ];
  const picked = choices.find((item) => item.key === choice);
  const inputLabel = isEn ? "Choose an item" : "Escolha um alimento";
  const condition = "prod == pizza";

  return (
    <PreviewFrame variant={variant} project="TooManyBots" evidence={hero ? (isEn ? "Local simulation" : "Simulação local") : (isEn ? "Example flow" : "Fluxo de exemplo")} icon={<Bot aria-hidden="true" />}>
      <div className={styles.flowBody}>
        {hero && (
          <div className={styles.flowTools}>
            <p>{isEn ? "Flow blocks" : "Blocos do fluxo"}</p>
            <span><MessageCircle aria-hidden="true" />{isEn ? "Message" : "Mensagem"}</span>
            <span><List aria-hidden="true" />{isEn ? "List" : "Lista"}</span>
            <span><GitBranch aria-hidden="true" />{isEn ? "Condition" : "Condição"}</span>
          </div>
        )}
        <div className={styles.flowCanvas}>
          <span className={styles.flowInput}><List aria-hidden="true" />{inputLabel}</span>
          <ArrowDown className={styles.flowArrow} aria-hidden="true" />
          <code className={styles.flowCondition}>{condition}</code>
          <div className={styles.branches}>
            {choices.map((item, index) => (
              <div key={item.key} className={styles.branch} data-active={item.key === choice ? "" : undefined}>
                <span>{index === 0 ? (isEn ? "Yes" : "Sim") : (isEn ? "No" : "Não")}</span>
                <span className={styles.branchResult}>{item.result}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {hero && (
        <div className={styles.flowControls}>
          <div className={styles.options} role="group" aria-label={inputLabel}>
            {choices.map((item) => (
              <button key={item.key} type="button" aria-pressed={item.key === choice} onClick={() => setChoice(item.key)}>
                {item.label}
              </button>
            ))}
          </div>
          <p className={styles.flowStatus} role="status">
            {picked ? <><code>prod = {picked.value}</code> <ArrowRight aria-hidden="true" /> <span>{picked.result}</span></> :
              (isEn ? "Select an item to test the branch." : "Selecione um alimento para testar o caminho.")}
          </p>
        </div>
      )}
    </PreviewFrame>
  );
}

const AURA_EVALUATED = 170;
// Public Aura offline report, section 3.1 (agent_eval_report.md).
const auraActions = [
  { id: "no-action", pt: "Nenhuma ação", en: "No action", count: 76 },
  { id: "priority", pt: "Aviso de prioridade", en: "Priority notice", count: 31 },
  { id: "tier", pt: "Antecipação de nível", en: "Tier anticipation", count: 28 },
  { id: "education", pt: "Educação de benefício", en: "Benefit education", count: 26 },
  { id: "other", pt: "Outras ações", en: "Other actions", count: 9 },
];

function AuraPreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  const [selected, setSelected] = useState(auraActions[0]);
  const hero = variant === "hero";
  const actionName = isEn ? selected.en : selected.pt;
  const selectedShare = new Intl.NumberFormat(isEn ? "en" : "pt-BR", {
    style: "percent", maximumFractionDigits: 1,
  }).format(selected.count / AURA_EVALUATED);

  return (
    <PreviewFrame variant={variant} project="Aura" evidence={isEn ? "Offline evaluation" : "Avaliação offline"} icon={<ChartNoAxesColumnIncreasing aria-hidden="true" />}>
      <div className={styles.aura}>
        <div className={styles.auraTotal}>
          <strong>{AURA_EVALUATED}</strong>
          <span>{isEn ? "synthetic profiles" : "perfis sintéticos"}</span>
        </div>
        <ul aria-label={isEn ? "Decision distribution" : "Distribuição das decisões"} className={styles.auraActions}>
          {auraActions.map((action) => {
            const label = isEn ? action.en : action.pt;
            const bar = <><span>{label}</span><span className={styles.auraBar} aria-hidden="true"><i style={{ width: `${action.count / auraActions[0].count * 100}%` }} /></span><strong>{action.count}</strong></>;

            return (
              <li key={action.id}>
                {hero ? (
                  <button type="button" aria-pressed={action.id === selected.id} onClick={() => setSelected(action)}>{bar}</button>
                ) : <div>{bar}</div>}
              </li>
            );
          })}
        </ul>
      </div>
      {hero && (
        <p className={styles.auraStatus} role="status">
          <strong>{actionName}</strong> <span>· {selected.count}/{AURA_EVALUATED} ({selectedShare})</span>
        </p>
      )}
    </PreviewFrame>
  );
}

function InterpreterPreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  const steps = isEn
    ? ["Message received via Baileys", "Queued for this conversation", "Input resolved by the flow", "Response sent via WhatsApp"]
    : ["Mensagem recebida via Baileys", "Entrada na fila da conversa", "Entrada resolvida pelo fluxo", "Resposta enviada via WhatsApp"];

  return (
    <PreviewFrame variant={variant} project="tmb-interpreter" evidence={isEn ? "Illustrative trace" : "Exemplo de execução"} icon={<Terminal aria-hidden="true" />}>
      <div className={styles.trace}>
        <div><Code2 aria-hidden="true" /><code>flow.tmb</code></div>
        <ol>
          {steps.map((step, index) => (
            <li key={step}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{step}</li>
          ))}
        </ol>
      </div>
    </PreviewFrame>
  );
}

function BankPreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  const exampleBalance = 1000;
  const exampleTransfer = 80;
  const formatMoney = new Intl.NumberFormat(isEn ? "en" : "pt-BR", { style: "currency", currency: "BRL" });

  return (
    <PreviewFrame variant={variant} project="Chupe Bank" evidence={isEn ? "Fictional account" : "Conta fictícia"} icon={<CreditCard aria-hidden="true" />}>
      <div className={styles.bank}>
        <div className={styles.balance}>
          <p>{isEn ? "Balance after transfer" : "Saldo após transferência"}</p>
          <strong>{formatMoney.format(exampleBalance - exampleTransfer)}</strong>
        </div>
        <div className={styles.transfer}>
          <ArrowUpRight aria-hidden="true" />
          <span>{isEn ? "Simulated transfer" : "Transferência simulada"}</span>
          <span>−{formatMoney.format(exampleTransfer)}</span>
        </div>
      </div>
    </PreviewFrame>
  );
}

function VoicePreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  return (
    <PreviewFrame variant={variant} project="Alexa + Ollama" evidence={isEn ? "Documented example" : "Exemplo documentado"} icon={<AudioLines aria-hidden="true" />}>
      <div className={styles.voice}>
        <div className={styles.voiceSignal} aria-hidden="true"><AudioLines /></div>
        <div>
          <p>{isEn ? "What is the capital of France?" : "Qual é a capital da França?"}</p>
          <p className={styles.voiceRoute}>Alexa <ArrowRight aria-hidden="true" /> Flask <ArrowRight aria-hidden="true" /> Ollama</p>
          <p className={styles.voiceAnswer}><ArrowDownLeft aria-hidden="true" />{isEn ? "Response: Paris" : "Resposta: Paris"}</p>
        </div>
      </div>
    </PreviewFrame>
  );
}

function OpportunitiesPreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  return (
    <PreviewFrame variant={variant} project="NuhCorre" evidence={isEn ? "Example listing" : "Exemplo de vaga"} icon={<BriefcaseBusiness aria-hidden="true" />}>
      <div className={styles.opportunities}>
        <div className={styles.opportunitySearch}><Search aria-hidden="true" />{isEn ? "Jobs and training" : "Vagas e formação"}</div>
        <div className={styles.opportunity}>
          <strong>{isEn ? "Software internship" : "Estágio em software"}</strong>
          <span><MapPin aria-hidden="true" />Recife, PE</span>
        </div>
      </div>
    </PreviewFrame>
  );
}

function CharadaPreview({ variant, isEn }: { variant: Variant; isEn: boolean }) {
  const guess = "TRENS";
  const clues = isEn ? "T, R, E correct; N, S absent" : "T, R, E corretas; N, S ausentes";

  return (
    <PreviewFrame variant={variant} project="Charada Bot" evidence={isEn ? "Example guess" : "Exemplo de palpite"} icon={<MessageCircle aria-hidden="true" />}>
      <div className={styles.riddle}>
        <div aria-label={`${guess} · ${clues}`} className={styles.letters}>
          {[...guess].map((letter, index) => (
            <span key={letter} aria-hidden="true" data-clue={index < 3 ? "correct" : "absent"}>{letter}</span>
          ))}
        </div>
        <p><CircleCheck aria-hidden="true" />{clues}</p>
        <p>{isEn ? "Possible word" : "Palavra possível"} <strong>TREVO</strong></p>
      </div>
    </PreviewFrame>
  );
}

const previews = new Map([
  ["najort1/toomanybots", FlowPreview],
  ["najort1/projeto-aura", AuraPreview],
  ["najort1/toomanybots_interpreter", InterpreterPreview],
  ["najort1/chupe-bank", BankPreview],
  ["najort1/alexa-ollama", VoicePreview],
  ["najort1/projetodemoday", OpportunitiesPreview],
  ["najort1/charada-bot", CharadaPreview],
]);

export function ProjectPreview({ project, variant = "card" }: { project: ProjectPublic; variant?: Variant }) {
  const { isEn, locale, localized } = useLocale();
  const repository = project.github_repo_name?.trim().toLowerCase();
  const Preview = repository ? previews.get(repository) : undefined;

  if (Preview) {
    return <Preview variant={variant} isEn={isEn} />;
  }

  const title = projectDisplayName(localized(project.title, project.translations, "title") || project.title);
  const generated = project.product_preview;

  if (isUsableProductPreview(generated)) {
    const Icon = productPreviewIcons[generated.kind];
    return (
      <PreviewFrame
        variant={variant}
        project={title}
        evidence={isEn ? "AI-generated preview" : "Prévia gerada por IA"}
        icon={<Icon aria-hidden="true" />}
        generatedKind={generated.kind}
      >
        <GeneratedProjectPreview preview={generated} variant={variant} locale={locale} />
      </PreviewFrame>
    );
  }

  const localizedCopy = project.translations?.[locale]?.business_copy;
  const copy = project.business_copy;
  const description = localizedCopy?.pitch || localizedCopy?.problem_solved || copy?.pitch || copy?.problem_solved;
  const technologies = Array.from(new Set(project.detected_stack)).slice(0, 3);

  return (
    <PreviewFrame
      variant={variant}
      project={title}
      evidence={isEn ? "Project overview" : "Visão geral"}
      icon={<Layers3 aria-hidden="true" />}
    >
      <div className={styles.overview} data-preview-overview="">
        {description ? <p>{description}</p> : <p>{title}</p>}
        {technologies.length > 0 && (
          <ul aria-label={isEn ? "Technologies" : "Tecnologias"}>
            {technologies.map((name) => <li key={name}>{name}</li>)}
          </ul>
        )}
      </div>
    </PreviewFrame>
  );
}
