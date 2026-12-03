/**
 * Frozen TypeScript API Contracts for Dynamic Autonomous Engineering Portfolio
 * Monorepo contract between Backend (FastAPI + Pydantic v2) and Frontend (Next.js 15 App Router)
 */

export type PersonaMode = "business" | "technical";
export type LocaleMode = "pt" | "en";

export type ProjectSource = "GITHUB_AI" | "MANUAL";

export type ProjectStatus =
  | "APPROVED"
  | "REJECTED"
  | "HIDDEN"
  | "DRAFT"
  | "PENDING";

export type ReferenceStatus = "PENDING" | "PUBLISHED" | "REJECTED";

export type SyncRunStatus = "RUNNING" | "SUCCESS" | "FAILED" | "PARTIAL";

export type SyncTriggerType =
  | "SCHEDULED"
  | "MANUAL_ADMIN"
  | "CLI_DRY_RUN"
  | "CLI_SYNC";

export interface JudgeConfig {
  system_prompt: string;
  min_score_approval: number;
  ignored_repos: string[];
  max_tokens_per_repo: number;
  ai_provider: string;
}

export interface StackGroup {
  domain: string;
  items: string[];
}

export interface OutcomeMetric {
  label: string;
  value: string;
}

export interface SiteSettings {
  owner_name: string;
  owner_title: string;
  avatar_url?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  email?: string | null;
  cv_url?: string | null;
  location?: string | null;
  availability_note?: string | null;

  // Dual-Persona Texts
  business_headline: string;
  business_bio: string;
  business_summary: string;
  technical_headline: string;
  technical_bio: string;
  technical_summary: string;

  // About Section Texts
  about_title?: string | null;
  about_body?: string | null;

  // Stack Groups
  stack_groups?: StackGroup[] | null;

  // SEO
  seo_description?: string | null;
  seo_og_image?: string | null;
  seo_keywords?: string[] | null;

  // i18n Translations (e.g. { en: { ... } })
  translations?: Record<string, any> | null;

  updated_at: string;
}

export interface SiteSettingsAdmin extends SiteSettings {
  id: number;
  judge_config: JudgeConfig;
}

export interface BusinessCopy {
  pitch: string;
  target_audience: string;
  business_value: string;
  problem_solved: string;
}

export interface TechnicalCopy {
  architecture_summary: string;
  key_patterns: string | string[];
  tech_highlights: string | string[];
  trade_offs: string;
}

/**
 * Safely normalizes key_patterns / tech_highlights which may arrive as string or string[]
 */
export function normalizeListField(field?: string | string[] | null): string[] {
  if (!field) return [];
  if (Array.isArray(field)) return field.filter(Boolean);
  return field
    .split(/\r?\n|;/)
    .map((s) => s.replace(/^[-*•\d.]\s*/, "").trim())
    .filter(Boolean);
}

export type ProductPreviewKind = "workflow" | "dashboard" | "conversation" | "terminal" | "workspace";

export interface ProductPreviewText {
  pt: string;
  en: string;
}

export interface ProductPreview {
  kind: ProductPreviewKind;
  title: ProductPreviewText;
  items: { label: ProductPreviewText; value: ProductPreviewText }[];
  source_path: string;
}

export interface ProjectPublic {
  id: string;
  slug: string;
  source: ProjectSource;
  github_repo_id?: number | null;
  github_repo_name?: string | null;
  github_repo_url?: string | null;
  demo_url?: string | null;
  last_commit_sha?: string | null;
  stars: number;
  forks: number;
  primary_language?: string | null;
  status: ProjectStatus;
  is_locked: boolean;
  is_featured: boolean;
  display_order: number;
  title: string;
  ai_score?: number | null;
  detected_stack: string[];
  business_copy?: BusinessCopy | null;
  technical_copy?: TechnicalCopy | null;
  outcome_metrics?: OutcomeMetric[] | null;
  mermaid_diagram?: string | null;
  product_preview?: ProductPreview | null;
  translations?: Record<string, {
    title?: string;
    business_copy?: BusinessCopy;
    technical_copy?: TechnicalCopy;
    [key: string]: any;
  }> | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectCemetery {
  id: string;
  slug: string;
  source: ProjectSource;
  github_repo_name?: string | null;
  github_repo_url?: string | null;
  stars: number;
  primary_language?: string | null;
  status: "REJECTED";
  title: string;
  ai_score?: number | null;
  detected_stack: string[];
  technical_justification?: string | null;
  rejection_roast?: string | null;
  created_at: string;
}

export interface ProjectAdmin extends ProjectPublic {
  ai_status?: "APPROVED" | "REJECTED" | null;
  ai_technical_justification?: string | null;
  ai_rejection_roast?: string | null;
  ai_detected_stack: string[];
  ai_business_copy?: BusinessCopy | null;
  ai_technical_copy?: TechnicalCopy | null;
  ai_mermaid_diagram?: string | null;
  ai_product_preview?: ProductPreview | null;
  human_overrides: Record<string, unknown>;
}

export interface ProjectCreateInput {
  title: string;
  slug?: string;
  source?: ProjectSource;
  status?: ProjectStatus;
  is_locked?: boolean;
  is_featured?: boolean;
  display_order?: number;
  detected_stack?: string[];
  demo_url?: string | null;
  outcome_metrics?: OutcomeMetric[] | null;
  business_copy?: BusinessCopy | null;
  technical_copy?: TechnicalCopy | null;
  mermaid_diagram?: string | null;
}

export interface ProjectUpdateInput {
  title?: string;
  slug?: string;
  status?: ProjectStatus;
  is_locked?: boolean;
  is_featured?: boolean;
  display_order?: number;
  detected_stack?: string[];
  demo_url?: string | null;
  outcome_metrics?: OutcomeMetric[] | null;
  business_copy?: BusinessCopy | null;
  technical_copy?: TechnicalCopy | null;
  mermaid_diagram?: string | null;
  human_overrides?: Record<string, unknown>;
}

export interface GraphNode {
  id: string;
  name: string;
  group: "project" | "technology" | "domain";
  val: number;
  color?: string;
  slug?: string;
}

export interface GraphLink {
  source: string;
  target: string;
  relationship: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

export interface ReferenceCreate {
  relationship_type: string;
  content: string;
  project_id?: string | null;
}

export interface ReferencePublic {
  id: string;
  author_name: string;
  author_avatar_url?: string | null;
  author_profile_url?: string | null;
  relationship_type: string;
  content: string;
  project_id?: string | null;
  is_featured: boolean;
  created_at: string;
}

export interface ReferenceAdmin extends ReferencePublic {
  oauth_provider: "github" | "linkedin" | string;
  oauth_user_id: string;
  status: ReferenceStatus;
  updated_at: string;
}

export interface SyncRun {
  id: string;
  started_at: string;
  completed_at?: string | null;
  trigger_type: SyncTriggerType;
  status: SyncRunStatus;
  repos_scanned: number;
  repos_skipped: number;
  repos_analyzed_llm: number;
  repos_approved: number;
  repos_rejected: number;
  error_summary?: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AuthUser {
  id: string;
  username: string;
  role: "admin" | "guest";
  oauth_provider?: "github" | "linkedin" | string;
  oauth_user_id?: string;
  author_name?: string;
  author_avatar_url?: string | null;
  author_profile_url?: string | null;
}

export interface HealthCheckResponse {
  status: "ok" | "degraded";
  environment: string;
  database: string;
  timestamp: string;
  details?: Record<string, unknown> | null;
}

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
  website?: string; // Honeypot field
}

export interface ContactResponse {
  success: boolean;
  message?: string;
  error?: string;
}
