import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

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
// 1. CAPAS DOS PROJETOS
// ------------------------------------------------------------------
console.log("CHECK 1: Project covers and sharing preview");

const { PORTFOLIO_PREVIEW } = await import(
  pathToFileURL(path.join(frontendDir, "src", "lib", "portfolio-brand.ts"))
);
const previewFile = path.join(frontendDir, "public", PORTFOLIO_PREVIEW.url);
const exists = fs.existsSync(previewFile);
assert(exists, "The shared Open Graph preview points to a public image");
if (exists) {
  const png = fs.readFileSync(previewFile);
  assert(
    png.readUInt32BE(16) === PORTFOLIO_PREVIEW.width && png.readUInt32BE(20) === PORTFOLIO_PREVIEW.height,
    "Open Graph dimensions match the PNG"
  );
}

const { deriveProjectCoverDiagram } = await import(
  pathToFileURL(path.join(frontendDir, "src", "lib", "project-cover-diagram.ts"))
);
const bankCover = deriveProjectCoverDiagram({
  slug: "chupe-bank",
  title: "Chupe Bank",
  stack: ["Java", "Spring Boot", "React"],
});
assert(
  bankCover.sourceType === "stack" &&
    bankCover.nodes.some((node) => node.isRoot && node.rawLabel === "Chupe Bank") &&
    bankCover.nodes.some((node) => node.rawLabel === "Spring Boot"),
  "A bank project cover uses its own title and stack"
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
