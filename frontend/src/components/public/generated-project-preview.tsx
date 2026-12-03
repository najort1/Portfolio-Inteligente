import {
  GitBranch, LayoutDashboard, MessageCircle, PanelsTopLeft, Terminal,
} from "lucide-react";
import type { LocaleMode, ProductPreview, ProductPreviewKind } from "@/lib/types";
import styles from "./generated-project-preview.module.css";

export const productPreviewIcons = {
  workflow: GitBranch,
  dashboard: LayoutDashboard,
  conversation: MessageCircle,
  terminal: Terminal,
  workspace: PanelsTopLeft,
} satisfies Record<ProductPreviewKind, typeof GitBranch>;

function isShortText(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && [...value].length <= limit;
}

function isLocalizedText(value: unknown, limit: number) {
  return typeof value === "object" && value !== null &&
    "pt" in value && isShortText(value.pt, limit) && "en" in value && isShortText(value.en, limit);
}

// External data from older deployments can be missing or have a prior schema.
export function isUsableProductPreview(preview: ProductPreview | null | undefined): preview is ProductPreview {
  return Boolean(
    preview &&
    Object.hasOwn(productPreviewIcons, preview.kind) &&
    isLocalizedText(preview.title, 52) &&
    isShortText(preview.source_path, 160) &&
    Array.isArray(preview.items) &&
    preview.items.length >= 2 && preview.items.length <= 4 &&
    preview.items.every((item) => item && isLocalizedText(item.label, 36) && isLocalizedText(item.value, 92)),
  );
}

function workflowLabel(label: string, stepNumber: number) {
  const prefix = label.match(/^(\d+)\.\s+(?=\S)/u);
  return prefix && Number(prefix[1]) === stepNumber ? label.slice(prefix[0].length) : label;
}

export function GeneratedProjectPreview({
  preview,
  variant,
  locale,
}: {
  preview: ProductPreview;
  variant: "card" | "hero";
  locale: LocaleMode;
}) {
  const hero = variant === "hero";
  const kind = preview.kind;
  const cardItemLimit = kind === "workflow" ? 3 : 2;
  const items = hero ? preview.items : preview.items.slice(0, cardItemLimit);

  return (
    <div className={`${styles.product} ${styles[kind]}`} data-layout={variant}>
      <p className={styles.title}>{preview.title[locale]}</p>
      {kind === "workflow" ? (
        <ol className={styles.steps}>
          {items.map((item, index) => (
            <li key={index}>
              <span className={styles.stepIndex} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <p className={styles.label}>{workflowLabel(item.label[locale], index + 1)}</p>
                <p className={styles.value}>{item.value[locale]}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <dl className={styles.entries}>
          {items.map((item, index) => (
            <div className={styles.entry} key={index}>
              <dt className={styles.label}>{item.label[locale]}</dt>
              <dd className={styles.value}>{item.value[locale]}</dd>
            </div>
          ))}
        </dl>
      )}
      {hero && (
        <p className={styles.source}>
          <span>{locale === "en" ? "Repository source" : "Fonte no repositório"}</span>
          <code>{preview.source_path}</code>
        </p>
      )}
    </div>
  );
}
