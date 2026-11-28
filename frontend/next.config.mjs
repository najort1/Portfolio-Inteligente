/**
 * Opt-in same-origin API mode.
 *
 * Default (flag absent or any other value): the browser talks to
 * NEXT_PUBLIC_API_URL directly and no rewrite/proxy is registered, preserving the
 * historical development behaviour.
 *
 * `NEXT_PUBLIC_API_MODE=same-origin`: the browser only issues relative requests to
 * this Next.js origin and the `rewrites()` allowlist below forwards exactly three
 * API surfaces to the backend. `/api/internal/*`, `/health` and `/api/revalidate`
 * are never proxied, so the frontend cannot become an open proxy.
 */
const SAME_ORIGIN_API_MODE = "same-origin";

const apiMode = (process.env.NEXT_PUBLIC_API_MODE || "").trim().toLowerCase();
const isSameOriginApiMode = apiMode === SAME_ORIGIN_API_MODE;

/**
 * Resolves BACKEND_INTERNAL_URL as the absolute rewrite destination.
 *
 * BACKEND_INTERNAL_URL is a server-only, non-secret destination: the private HTTP
 * service name inside a Docker network (e.g. http://backend:8000) or an explicit
 * HTTPS managed backend origin. It must never carry credentials, because Next.js
 * rewrites store it in memory and a credentialed URL would be treated as a secret.
 *
 * Fail closed: in same-origin mode a missing or malformed destination aborts the
 * config load, so `next build`/`next start` refuse to run instead of silently
 * proxying to a guessed or client-derivable host.
 */
function resolveBackendDestination() {
  const raw = (process.env.BACKEND_INTERNAL_URL || "").trim();

  if (!raw) {
    throw new Error(
      "NEXT_PUBLIC_API_MODE=same-origin requires BACKEND_INTERNAL_URL (absolute http(s) destination, e.g. http://backend:8000 inside Docker or https://api.example.com)."
    );
  }

  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(
      "BACKEND_INTERNAL_URL must be an absolute URL such as http://backend:8000 or https://api.example.com."
    );
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("BACKEND_INTERNAL_URL must use the http: or https: scheme.");
  }

  if (parsed.username || parsed.password) {
    throw new Error("BACKEND_INTERNAL_URL must not contain credentials.");
  }

  if (parsed.search || parsed.hash) {
    throw new Error("BACKEND_INTERNAL_URL must not contain a query string or fragment.");
  }

  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
}

// Validated eagerly so a misconfigured same-origin deployment fails at boot time.
const sameOriginBackendDestination = isSameOriginApiMode
  ? resolveBackendDestination()
  : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    if (!isSameOriginApiMode || !sameOriginBackendDestination) {
      // Development default: direct browser -> NEXT_PUBLIC_API_URL, no proxy.
      return [];
    }
    return [
      {
        source: "/api/public/:path*",
        destination: `${sameOriginBackendDestination}/api/public/:path*`,
      },
      {
        source: "/api/auth/:path*",
        destination: `${sameOriginBackendDestination}/api/auth/:path*`,
      },
      {
        source: "/api/admin/:path*",
        destination: `${sameOriginBackendDestination}/api/admin/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'media.licdn.com',
      },
    ],
  },
  async headers() {
    // Determine backend API origin for connect-src
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    let apiOrigin = '';
    try {
      const parsed = new URL(apiUrl);
      apiOrigin = parsed.origin;
    } catch {
      apiOrigin = 'http://localhost:8000';
    }

    // Connect-src tightened strictly to 'self', the backend API origin, and local fallback
    // Note: script-src retains 'unsafe-inline' and 'unsafe-eval' due to Next.js development/runtime hydration
    // and Mermaid.js diagram layout compilation (dagre/d3). Inline/eval hardening is deferred to a future build pass.
    const connectSources = ["'self'", apiOrigin, 'http://127.0.0.1:8000', 'http://localhost:8000']
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(' ');

    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://images.unsplash.com https://avatars.githubusercontent.com https://media.licdn.com",
      "font-src 'self' data:",
      `connect-src ${connectSources}`,
      "object-src 'none'",
      "frame-ancestors 'none'",
    ].join('; ');

    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: csp,
          },
        ],
      },
    ];
  },
};

export default nextConfig;
