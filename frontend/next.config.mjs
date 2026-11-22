/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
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
