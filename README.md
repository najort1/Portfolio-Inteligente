# Dynamic Autonomous Engineering Portfolio

A modern, dual-persona (Business & Technical) engineering portfolio with autonomous GitHub repository ingestion, AI evaluation, interactive architecture graph, verified social references, and a CRUD Cemetery.

## Monorepo Architecture

- **`backend/`**: Python 3.12+ / FastAPI / SQLAlchemy 2.0 Async / Alembic / Pydantic v2 / PostgreSQL 16
  - Dual persona site settings (Business & Technical)
  - Core Resolver: deterministic Human Overrides vs AI Evaluation engine
  - Idempotent PT-BR seed database with architecture diagrams (Mermaid.js)
  - RESTful APIs for public consumption and administrative controls
- **`frontend/`**: Next.js 15 (App Router) / React 19 / TypeScript / Tailwind CSS / Radix UI
  - Dual-persona view toggle (Recruiter/Client vs Tech Lead/Architect)
  - Responsive layout, frozen TypeScript contracts, and public API consumption

## Quickstart with Docker Compose

1. Clone the repository and copy the environment variables:
   ```bash
   cp .env.example .env
   ```

2. Spin up the full stack (PostgreSQL, FastAPI Backend, Next.js Frontend):
   ```bash
   docker compose up --build
   ```
   *Note: Database migrations are executed automatically upon container startup via `docker-entrypoint.sh` before Uvicorn starts.*

3. Access the services:
   - Backend API & OpenAPI Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
   - Backend Healthcheck: [http://localhost:8000/health](http://localhost:8000/health)
   - Frontend Web App: [http://localhost:3000](http://localhost:3000)

## Upgrading Existing Deployments (Database Migrations)

When upgrading existing deployments (e.g. from Slice 1 or revision 001):
```bash
# Inside docker container or virtual environment:
alembic upgrade head
```
This applies migration `002_portfolio_polish` idempotently, adding i18n translation columns (`translations`), About/Stack/SEO CMS fields, case study metrics (`outcome_metrics`, `demo_url`), and the `contact_messages` table.

## Project Demo URLs & Site URL Configuration

- **Demo URLs (`demo_url`)**: Projects without a genuine public web demo have `demo_url` set to `None` in the database seed (avoiding hardcoded `localhost` links). Admins can configure genuine live demo URLs via `PUT /api/admin/projects/{id}` or the Admin Dashboard. When `demo_url` is absent, the frontend automatically omits the "Live Demo" button.
- **Site URL (`NEXT_PUBLIC_SITE_URL`)**: Set `NEXT_PUBLIC_SITE_URL` in `.env` (e.g. `https://lucasvasconcelos.dev`) to ensure OpenGraph metadata and canonical URLs point to the production domain.

## OAuth Authentication (GitHub Active / LinkedIn Optional)

Por padrão, apenas a autenticação via **GitHub** está habilitada para envio de recomendações sociais e login administrativo. A integração com **LinkedIn OAuth** permanece totalmente implementada no código, porém desabilitada por padrão (`ENABLE_LINKEDIN_OAUTH=false`) pois o LinkedIn exige uma organização corporativa verificada para liberar o produto de Sign-In.

Para reativar a autenticação com LinkedIn:
1. Configure as credenciais no arquivo `.env`:
   ```bash
   ENABLE_LINKEDIN_OAUTH=true
   NEXT_PUBLIC_ENABLE_LINKEDIN_OAUTH=true
   LINKEDIN_CLIENT_ID=sua_client_id_aqui
   LINKEDIN_CLIENT_SECRET=sua_client_secret_aqui
   ```
2. Reinicie os serviços (`docker compose up -d` ou reinicialização dos processos locais). O botão "Autenticar com LinkedIn" voltará a ser exibido no modal de recomendações e as rotas `/api/auth/linkedin/*` aceitarão conexões.

## Local Development (Without Docker)

### Backend

1. Navigate to the backend directory and create a virtual environment:
   ```bash
   cd backend
   python -m venv .venv
   source .venv/bin/activate  # On Windows: .venv\Scripts\Activate.ps1
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Run migrations and seed data:
   ```bash
   alembic upgrade head
   python -m app.services.seed
   ```

4. Run tests:
   ```bash
   pytest
   ```

5. Start the development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

### Frontend

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   pnpm install
   pnpm dev
   ```

## API Endpoints (Slice 1 - Walking Skeleton)

- `GET /health`: Healthcheck endpoint reporting status and database connectivity.
- `GET /api/public/site-settings`: Returns public site metadata for Business and Technical personas.
- `GET /api/public/projects`: Returns public approved and cemetery projects resolved through the Core Resolver.
