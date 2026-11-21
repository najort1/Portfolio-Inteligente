import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import crypto from "crypto";

/**
 * Constant-time string equality check using SHA-256 digests
 * to prevent timing side-channel attacks on secret comparison.
 */
function constantTimeCompare(a: string, b: string): boolean {
  if (!a || !b) return false;
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function isInsecureSecret(s?: string | null): boolean {
  if (!s) return true;
  const clean = s.trim().toLowerCase();
  const knownInsecure = [
    "dev-worker-secret-key",
    "change-me-to-a-secure-random-worker-secret",
    "change-me-to-a-secure-random-secret-token",
    "portfolio-internal-worker-secret",
    "change-me",
    "secret",
    "your_worker_secret_here",
  ];
  if (knownInsecure.includes(clean)) return true;
  if (clean.startsWith("change-me") || clean.startsWith("dev-") || clean.startsWith("your_")) {
    return true;
  }
  return false;
}

export async function POST(request: NextRequest) {
  const expectedSecret =
    process.env.WORKER_SECRET ||
    process.env.REVALIDATION_SECRET ||
    process.env.ADMIN_SECRET ||
    "dev-worker-secret-key";

  const isProduction =
    process.env.NODE_ENV === "production" ||
    process.env.ENVIRONMENT === "production";

  // AR-002: In production environments, fail closed if an insecure default or placeholder secret is configured
  if (isProduction && isInsecureSecret(expectedSecret)) {
    return NextResponse.json(
      { error: "Acesso negado: Segredo de revalidação inseguro ou padrão em ambiente de produção." },
      { status: 403 }
    );
  }

  const secretHeader = request.headers.get("x-worker-secret");
  const { searchParams } = new URL(request.url);
  const secretQuery = searchParams.get("secret");

  const providedSecret = secretHeader || secretQuery || "";

  if (!constantTimeCompare(providedSecret, expectedSecret)) {
    return NextResponse.json(
      { error: "Acesso não autorizado: X-Worker-Secret inválido ou ausente." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    // If no JSON body, proceed with searchParams
  }

  const tagsToRevalidate: string[] = [];

  if (Array.isArray(body.tags)) {
    for (const t of body.tags) {
      if (typeof t === "string") tagsToRevalidate.push(t);
    }
  }
  if (typeof body.tag === "string") {
    tagsToRevalidate.push(body.tag);
  }
  const tagParam = searchParams.get("tag");
  if (tagParam) {
    tagsToRevalidate.push(tagParam);
  }

  // If no tags or path or slugs provided, revalidate default tags
  if (
    tagsToRevalidate.length === 0 &&
    !body.path &&
    !searchParams.get("path") &&
    (!Array.isArray(body.slugs) || body.slugs.length === 0)
  ) {
    tagsToRevalidate.push("projects", "site-settings", "cemetery", "graph", "references");
  }

  for (const t of tagsToRevalidate) {
    revalidateTag(t);
  }

  revalidatePath("/");
  revalidatePath("/cemetery");
  revalidatePath("/crud-cemetery");

  if (Array.isArray(body.slugs)) {
    for (const slug of body.slugs) {
      if (typeof slug === "string") {
        revalidatePath(`/projects/${slug}`);
      }
    }
  }

  if (typeof body.path === "string") {
    revalidatePath(body.path);
  } else {
    const pathParam = searchParams.get("path");
    if (pathParam) {
      revalidatePath(pathParam);
    }
  }

  return NextResponse.json({
    revalidated: true,
    tags: tagsToRevalidate,
    now: Date.now(),
  });
}
