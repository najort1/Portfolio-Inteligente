import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const frontendDir = path.join(rootDir, "frontend");

let failedCount = 0;
let passedCount = 0;

function assert(condition, message, details = "") {
  if (condition) {
    console.log(`  [PASS] ${message}`);
    passedCount++;
  } else {
    console.error(`  [FAIL] ${message}`);
    if (details) console.error(`         Details: ${details}`);
    failedCount++;
  }
}

console.log("==================================================================");
console.log("QA ENGINEER AUTOMATED VERIFICATION SUITE — 4 PORTFOLIO DELIVERABLES");
console.log("==================================================================\n");

// ------------------------------------------------------------------
// 1. CAPAS DOS PROJETOS (project-covers.ts & project-cover.tsx)
// ------------------------------------------------------------------
console.log("CHECK 1: Project Covers (project-covers.ts & project-cover.tsx)");

const coversTsPath = path.join(frontendDir, "src", "lib", "project-covers.ts");
const coversTsContent = fs.readFileSync(coversTsPath, "utf-8");

// 1.1 Provar eliminação de capas genéricas antigas
const genericUnsplashUrls = [
  "photo-1486406146926-c627a92ad1ab", // prédio comercial
  "photo-1618005182384-a83a8bd57fbe", // onda roxa wallpaper macOS
  "photo-1526374965328-7f61d4dc18c5", // malha geométrica / verde Matrix
  "photo-1555066931-4365d14bab8c", // código fonte monitor
  "photo-1451187580459-43490279c0fa", // rede global de servidores
  "photo-1518770660439-4636190af475", // circuito microeletrônico
  "photo-1677442136019-21780efad99a", // rede neural
];

for (const id of genericUnsplashUrls) {
  assert(
    !coversTsContent.includes(id),
    `Generic cover eliminated: ${id}`
  );
}

// 1.2 Provar que Card 4 (pulse-metric-stream) manteve o dashboard escuro
assert(
  coversTsContent.includes("pulse-metric-stream") &&
  coversTsContent.includes("photo-1551288049-bebda4e38f71") &&
  coversTsContent.includes("Painel de análise de métricas"),
  "Card 4 (pulse-metric-stream) retains dark metrics dashboard image from Unsplash"
);

// 1.3 Validar arquivos de imagem locais em frontend/public/images/project-covers/
const localCoversDir = path.join(frontendDir, "public", "images", "project-covers");
const requiredPngs = [
  "bank-migration.png",
  "event-pipeline.png",
  "policy-mesh.png",
  "distributed-telemetry.png",
  "api-throughput.png",
];

for (const png of requiredPngs) {
  const filePath = path.join(localCoversDir, png);
  const exists = fs.existsSync(filePath);
  const size = exists ? fs.statSync(filePath).size : 0;
  assert(
    exists && size > 10000,
    `Local technical diagram asset exists and is non-empty: ${png} (${size} bytes)`
  );
}

// 1.4 Testar resolução de getProjectCover
// Dynamically import or evaluate getProjectCover logic
const { getProjectCover, DEFAULT_PROJECT_COVER } = await import(
  `file://${path.join(frontendDir, "src", "lib", "project-covers.ts")}`
);

// 4 projetos aprovados
const c1 = getProjectCover("legacy-bank-core-migration");
assert(
  c1.url === "/images/project-covers/bank-migration.png",
  "Resolution: 'legacy-bank-core-migration' -> bank-migration.png"
);

const c1_alias = getProjectCover("legacy-bank-migration");
assert(
  c1_alias.url === "/images/project-covers/bank-migration.png",
  "Resolution: 'legacy-bank-migration' -> bank-migration.png"
);

const c2 = getProjectCover("aurora-event-engine");
assert(
  c2.url === "/images/project-covers/event-pipeline.png",
  "Resolution: 'aurora-event-engine' -> event-pipeline.png"
);

const c3 = getProjectCover("sentinel-guard-mesh");
assert(
  c3.url === "/images/project-covers/policy-mesh.png",
  "Resolution: 'sentinel-guard-mesh' -> policy-mesh.png"
);

const c4 = getProjectCover("pulse-metric-stream");
assert(
  c4.url.includes("photo-1551288049-bebda4e38f71"),
  "Resolution: 'pulse-metric-stream' -> photo-1551288049-bebda4e38f71"
);

// Slots 5 e 6
const c5 = getProjectCover("distributed-telemetry");
assert(
  c5.url === "/images/project-covers/distributed-telemetry.png",
  "Resolution: slot 5 'distributed-telemetry' -> distributed-telemetry.png"
);

const c6 = getProjectCover("api-throughput");
assert(
  c6.url === "/images/project-covers/api-throughput.png",
  "Resolution: slot 6 'api-throughput' -> api-throughput.png"
);

// Fallbacks e keywords
const cFallbackEmpty = getProjectCover("");
assert(
  cFallbackEmpty.url === "/images/project-covers/distributed-telemetry.png",
  "Resolution: empty slug -> DEFAULT_PROJECT_COVER (distributed-telemetry.png)"
);

const cFallbackNull = getProjectCover(null);
assert(
  cFallbackNull.url === "/images/project-covers/distributed-telemetry.png",
  "Resolution: null slug -> DEFAULT_PROJECT_COVER (distributed-telemetry.png)"
);

const cKeywordAuth = getProjectCover("unknown-auth-service");
assert(
  cKeywordAuth.url === "/images/project-covers/policy-mesh.png",
  "Resolution: keyword 'auth' -> sentinel-guard-mesh (policy-mesh.png)"
);

const cKeywordEvent = getProjectCover("fast-event-streamer");
assert(
  cKeywordEvent.url === "/images/project-covers/event-pipeline.png",
  "Resolution: keyword 'event/stream' -> aurora-event-engine (event-pipeline.png)"
);

const cKeywordMetric = getProjectCover("server-metric-collector");
assert(
  cKeywordMetric.url.includes("photo-1551288049-bebda4e38f71"),
  "Resolution: keyword 'metric' -> pulse-metric-stream"
);

const cKeywordBank = getProjectCover("fintech-migration-worker");
assert(
  cKeywordBank.url === "/images/project-covers/bank-migration.png",
  "Resolution: keyword 'bank/migration' -> bank-migration.png"
);

const cStackTs = getProjectCover("custom-frontend", "TypeScript", ["React", "Next.js"]);
assert(
  cStackTs.url === "/images/project-covers/api-throughput.png",
  "Resolution: stack 'TypeScript/React' -> api-throughput.png"
);

// 1.5 Validar ProjectCover component loading e error handling
const coverComponentPath = path.join(frontendDir, "src", "components", "public", "project-cover.tsx");
const coverComponentContent = fs.readFileSync(coverComponentPath, "utf-8");

assert(
  coverComponentContent.includes('const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");'),
  "ProjectCover manages tri-state status ('loading' | 'loaded' | 'error')"
);
assert(
  coverComponentContent.includes('status !== "loaded"') &&
  coverComponentContent.includes("tech-grid-pattern") &&
  coverComponentContent.includes("<svg") &&
  coverComponentContent.includes("<Layers"),
  "ProjectCover renders inline SVG technical diagram placeholder during loading and error"
);
assert(
  coverComponentContent.includes('status !== "error"') &&
  coverComponentContent.includes('onError={() => setStatus("error")}') &&
  coverComponentContent.includes('onLoad={() => setStatus("loaded")}'),
  "ProjectCover unmounts broken Image on error and prevents broken visual artifacts"
);

// ------------------------------------------------------------------
// 2. BRILHO DO AVATAR NO HERO (home-client.tsx)
// ------------------------------------------------------------------
console.log("\nCHECK 2: Hero Avatar Glow & Orbs (home-client.tsx)");

const homeClientPath = path.join(frontendDir, "src", "components", "public", "home-client.tsx");
const homeClientContent = fs.readFileSync(homeClientPath, "utf-8");

// Halo sutil: opacity 20-35%, blur fino (-inset-0.5, blur-sm, opacity-20, group-hover:opacity-[0.35])
assert(
  homeClientContent.includes("-inset-0.5") &&
  homeClientContent.includes("blur-sm") &&
  homeClientContent.includes("opacity-20") &&
  homeClientContent.includes("group-hover:opacity-[0.35]"),
  "Avatar halo uses subtle glow: -inset-0.5, blur-sm, opacity-20 resting, 35% on hover"
);

assert(
  homeClientContent.includes("bg-gradient-to-r from-amber-500/60 via-orange-500/30 to-amber-500/50"),
  "Amber halo gradient attenuated with fractional opacity stops (500/60, 500/30, 500/50)"
);

// Card de perfil com borda de contraste fino e elegante
assert(
  homeClientContent.includes("border border-slate-800 group-hover:border-slate-700 transition-colors"),
  "Profile card uses fine, elegant contrast border (slate-800 -> slate-700 on hover)"
);

// Orb superior direito atenuado
assert(
  homeClientContent.includes('bg-amber-500/20 opacity-30'),
  "Top-right business ambient orb attenuated from opacity-80 down to opacity-30"
);

// ------------------------------------------------------------------
// 3. LIMPEZA DE EYEBROWS (home-client.tsx, about, stack, contact)
// ------------------------------------------------------------------
console.log("\nCHECK 3: Eyebrows Cleanup");

const aboutSectionPath = path.join(frontendDir, "src", "components", "public", "about-section.tsx");
const aboutContent = fs.readFileSync(aboutSectionPath, "utf-8");

const stackSectionPath = path.join(frontendDir, "src", "components", "public", "stack-section.tsx");
const stackContent = fs.readFileSync(stackSectionPath, "utf-8");

const contactSectionPath = path.join(frontendDir, "src", "components", "public", "contact-section.tsx");
const contactContent = fs.readFileSync(contactSectionPath, "utf-8");

// 3.1 Hero H1: status pill & persona pill removed above H1
assert(
  !homeClientContent.includes('{t("hero.status")}'),
  "Hero: status pill above H1 completely removed"
);
assert(
  !homeClientContent.includes('{isBusiness ? t("persona.business_active") : t("persona.technical_active")}'),
  "Hero: persona active pill above H1 completely removed"
);

// 3.2 Grafo section tag
assert(
  !homeClientContent.includes("// 01. ECOSSISTEMA_TECNOLOGICO_E_GRAFO"),
  "Grafo section: '// 01. ECOSSISTEMA_TECNOLOGICO_E_GRAFO' eyebrow removed"
);

// 3.3 Projetos section tag
assert(
  !homeClientContent.includes('{t("projects.section_tag")}'),
  "Projects section: 'projects.section_tag' eyebrow removed"
);

// 3.4 About section tag
assert(
  !aboutContent.includes('{t("about.section_tag")}'),
  "About section: 'about.section_tag' eyebrow removed"
);

// 3.5 Stack section tag
assert(
  !stackContent.includes('{t("stack.section_tag")}'),
  "Stack section: 'stack.section_tag' eyebrow removed"
);

// 3.6 Contato section tag
assert(
  !contactContent.includes('{t("contact.section_tag")}'),
  "Contact section: 'contact.section_tag' eyebrow removed"
);

// 3.7 Referências section tag
assert(
  !homeClientContent.includes('{t("references.section_tag")}'),
  "References section: 'references.section_tag' eyebrow removed"
);

// 3.8 Cemitério teaser tag
assert(
  !homeClientContent.includes('{t("cemetery.teaser_tag")}'),
  "Cemetery teaser on home: 'cemetery.teaser_tag' eyebrow removed"
);

// ------------------------------------------------------------------
// 4. DESANINHAMENTO DO HERO (Executive Summary sem card dentro de card)
// ------------------------------------------------------------------
console.log("\nCHECK 4: Hero Unnesting (Executive Summary)");

assert(
  !homeClientContent.includes("bg-[#070a12]/90 border border-[#1f293d] text-xs sm:text-sm text-slate-300 font-mono leading-relaxed shadow-inner"),
  "Hero Executive Summary: heavy boxed card container ('card dentro de card') eliminated"
);

assert(
  homeClientContent.includes("border-l-2 border-sky-500/40 py-1 pl-4 text-sm leading-relaxed text-slate-300"),
  "Hero Executive Summary: refactored to elegant quote-style callout with subtle left border"
);

assert(
  homeClientContent.includes("rounded-3xl bg-gradient-to-b from-[#0d121f]/95 via-[#090d16]/90 to-[#07090e] border border-[#1f293d]/90"),
  "Hero section outer container remains intact"
);

assert(
  homeClientContent.includes("relative w-64 sm:w-72 rounded-3xl bg-[#090d16] border border-slate-800"),
  "Profile card container remains intact"
);

// ------------------------------------------------------------------
// SUMMARY
// ------------------------------------------------------------------
console.log("\n==================================================================");
console.log(`TOTAL CHECKS: ${passedCount + failedCount} | PASSED: ${passedCount} | FAILED: ${failedCount}`);
console.log("==================================================================");

if (failedCount > 0) {
  process.exit(1);
} else {
  console.log("\nALL QA SPECIFICATIONS VERIFIED SUCCESSFULLY WITH HIGH CONFIDENCE.");
}
