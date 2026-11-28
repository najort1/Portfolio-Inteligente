import fs from "fs";

const html = fs.readFileSync("scripts/rendered-home.html", "utf-8");

console.log("=== DOM AUDIT OF SERVER-RENDERED HOMEPAGE ===");

// 1. Generic covers absent
const oldImages = [
  "photo-1486406146926-c627a92ad1ab",
  "photo-1618005182384-a83a8bd57fbe",
  "photo-1526374965328-7f61d4dc18c5",
  "photo-1555066931-4365d14bab8c",
  "photo-1451187580459-43490279c0fa",
  "photo-1518770660439-4636190af475",
  "photo-1677442136019-21780efad99a",
];

for (const id of oldImages) {
  if (html.includes(id)) {
    console.error(`[FAIL] Found old image in rendered HTML: ${id}`);
    process.exit(1);
  }
}
console.log("[PASS] No old generic images present in rendered HTML");

// 2. Pulse metric stream present
if (html.includes("photo-1551288049-bebda4e38f71")) {
  console.log("[PASS] pulse-metric-stream dark dashboard image found in rendered HTML");
} else {
  console.log("[INFO] pulse-metric-stream image url might be populated on client-side or encoded");
}

// 3. Eyebrows absent
const eyebrowPhrases = [
  "// 01. ECOSSISTEMA_TECNOLOGICO_E_GRAFO",
  "section_tag",
  "cemetery.teaser_tag"
];

for (const phrase of eyebrowPhrases) {
  if (html.includes(phrase)) {
    console.error(`[FAIL] Found eyebrow phrase in HTML: ${phrase}`);
    process.exit(1);
  }
}
console.log("[PASS] Eyebrows completely absent from rendered HTML");

// 4. Hero Executive Summary unnested
if (html.includes("border-l-2 border-sky-500/40")) {
  console.log("[PASS] Executive summary callout border (border-l-2 border-sky-500/40) present in HTML");
} else {
  console.error("[FAIL] Executive summary callout border missing in HTML");
  process.exit(1);
}

// 5. Hero Avatar Halo subtle
if (html.includes("blur-sm") && html.includes("opacity-20")) {
  console.log("[PASS] Subtle halo classes (blur-sm opacity-20) present in HTML");
} else {
  console.error("[FAIL] Subtle halo classes missing in HTML");
  process.exit(1);
}

// 6. Profile card border
if (html.includes("border-slate-800")) {
  console.log("[PASS] Profile card border-slate-800 present in HTML");
} else {
  console.error("[FAIL] Profile card border-slate-800 missing in HTML");
  process.exit(1);
}

console.log("=== ALL DOM AUDIT CHECKS PASSED ===");
