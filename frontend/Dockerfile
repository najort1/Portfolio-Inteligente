FROM node:20-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app

COPY package.json ./
RUN npm install

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# ---------------------------------------------------------------------------
# Public (non-secret) build-time configuration.
#
# Next.js inlines NEXT_PUBLIC_* values into the client bundle at build time, so a
# value that is not supplied here cannot be changed later by container env alone.
#
#  - NEXT_PUBLIC_API_MODE            "same-origin" opts into the /api rewrite proxy;
#                                    absent/other keeps the direct-backend dev default.
#  - NEXT_PUBLIC_API_URL             absolute backend origin used when the flag is absent.
#  - NEXT_PUBLIC_SITE_URL            canonical public site origin (also set at runtime
#                                    for metadataBase; build value wins for inlined reads).
#  - NEXT_PUBLIC_ENABLE_LINKEDIN_OAUTH  public feature toggle already used by the UI.
#  - BACKEND_INTERNAL_URL            absolute, credential-free rewrite destination
#                                    (http://backend:8000 inside Docker, or an explicit
#                                    HTTPS managed backend). Consumed by next.config.mjs
#                                    at build time and by SSR at runtime.
#
# Never pass secrets as build args: ARG/ENV history is visible in the image metadata.
# ---------------------------------------------------------------------------
ARG NEXT_PUBLIC_API_MODE=""
ARG NEXT_PUBLIC_API_URL="http://localhost:8000"
ARG NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ARG NEXT_PUBLIC_ENABLE_LINKEDIN_OAUTH="false"
ARG BACKEND_INTERNAL_URL=""

ENV NEXT_PUBLIC_API_MODE=${NEXT_PUBLIC_API_MODE} \
    NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL} \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_ENABLE_LINKEDIN_OAUTH=${NEXT_PUBLIC_ENABLE_LINKEDIN_OAUTH} \
    BACKEND_INTERNAL_URL=${BACKEND_INTERNAL_URL}

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
# next.config.mjs is read again by `next start`; without it the rewrites allowlist
# would be absent at runtime even though the client bundle was built for same-origin.
COPY --from=builder /app/next.config.mjs ./next.config.mjs

USER nextjs

EXPOSE 3000

# Runtime configuration (overridable with `docker run -e ...`).
#  - NEXT_PUBLIC_SITE_URL is read again at runtime by the root layout, so it may be
#    adjusted without rebuilding; inlined NEXT_PUBLIC_* reads still use build values.
#  - BACKEND_INTERNAL_URL is the SSR destination and must remain credential-free.
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ENV BACKEND_INTERNAL_URL=""

CMD ["npm", "start"]
