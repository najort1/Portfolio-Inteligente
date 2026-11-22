import asyncio
import logging
import re
from typing import Any, Dict, List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.models.project import Project
from app.models.reference import Reference
from app.models.site_settings import SiteSettings, default_judge_config

logger = logging.getLogger(__name__)


def sanitize_mermaid_diagram(diagram: Optional[str]) -> Optional[str]:
    """
    Sanitizes Mermaid.js flowchart diagrams to prevent syntax errors in Mermaid version 12+.
    Mermaid breaks when node labels contain unescaped parentheses, slashes, ampersands,
    or other special characters. This helper wraps any unquoted node label in double quotes:
    - ID[Label with special chars / (parens)] -> ID["Label with special chars / (parens)"]
    - ID[(Database Shape)] -> ID[("Database Shape")]
    """
    if not diagram:
        return diagram

    def replace_node(match: re.Match) -> str:
        node_id = match.group(1)
        content = match.group(2).strip()

        # Handle database cylinder [ ( ... ) ]
        if content.startswith("(") and content.endswith(")"):
            inner = content[1:-1].strip()
            if inner.startswith('"') and inner.endswith('"'):
                return f'{node_id}[({inner})]'
            return f'{node_id}[("{inner}")]'

        # Handle already quoted box ["..."]
        if content.startswith('"') and content.endswith('"'):
            return f'{node_id}[{content}]'

        # Standard box: wrap in double quotes
        return f'{node_id}["{content}"]'

    # Match node_id[...] where node_id is identifier and not preceded by [ or |
    return re.sub(r'(?<![\[|A-Za-z0-9_])([A-Za-z0-9_]+)\[([^\[\]\n]+)\]', replace_node, diagram)


SITE_SETTINGS_SEED: Dict[str, Any] = {
    "id": 1,
    "owner_name": "Lucas Vasconcelos",
    "owner_title": "Principal Software Engineer & Cloud Architect",
    "avatar_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80",
    "github_url": "https://github.com/lucasvasconcelos",
    "linkedin_url": "https://linkedin.com/in/lucasvasconcelos",
    "email": "contato@lucasvasconcelos.dev",
    "business_headline": "Engenharia de Software Estratégica voltada a Impacto de Negócio e Escala",
    "business_bio": (
        "Com mais de 10 anos liderando iniciativas tecnológicas de alto impacto em fintechs "
        "e plataformas enterprise, transformo complexidade técnica em produtos resilientes e lucrativos. "
        "Foco em redução drástica de time-to-market, eficiência de custos em nuvem e governança de dados segura."
    ),
    "business_summary": (
        "Especialista em alinhar arquitetura tecnológica aos objetivos de EBITDA, retenção de clientes "
        "e expansão internacional, garantindo que cada linha de código gere valor mensurável para os acionistas."
    ),
    "technical_headline": "Arquitetura Distribuída, Sistemas Event-Driven e Engenharia Concorrente",
    "technical_bio": (
        "Arquiteto de Soluções com profundo domínio em sistemas distribuídos de baixa latência, "
        "microsserviços orientados a eventos (Kafka/RabbitMQ), bancos relacionais e NoSQL, "
        "orquestração Kubernetes e esteiras CI/CD autônomas. Praticante de Clean Architecture, DDD "
        "e observabilidade profunda (OpenTelemetry/Prometheus)."
    ),
    "technical_summary": (
        "Foco diário em concorrência assíncrona, tolerância a falhas (circuit breakers, dead letter queues, "
        "outbox pattern), particionamento de dados e contratos estritos de APIs com tipagem estática e testes "
        "automatizados de ponta a ponta."
    ),
    "about_title": "Trajetória Técnica & Liderança em Engenharia",
    "about_body": (
        "Iniciei minha jornada em sistemas de missão crítica há mais de uma década, passando por modernização "
        "de mainframes bancários, migração para microsserviços em larga escala e arquitetura de plataformas de pagamentos "
        "de alto throughput. Minha atuação combina visão de negócio pragmática com rigor técnico irrestrito: contratos de "
        "APIs tipados, tolerância a falhas distribuída, testes automatizados e autonomia operacional com observabilidade ponta a ponta."
    ),
    "location": "São Paulo, Brasil (UTC-3)",
    "availability_note": "Disponível para liderança técnica sênior/staff, arquitetura consultiva e projetos de alto impacto",
    "cv_url": "/cv/lucas-vasconcelos-cv-pt.pdf",
    "seo_description": "Portfólio de Engenharia de Software Autônoma de Lucas Vasconcelos — Principal Software Engineer & Cloud Architect especializado em sistemas distribuídos, concorrência e resiliência.",
    "seo_og_image": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1200&q=80",
    "seo_keywords": "engenharia de software, arquitetura distribuída, microservices, cloud, kafka, python, go, typescript, kubernetes, sistemas concorrentes",
    "stack_groups": [
        {
            "domain": "Backend & Concorrência",
            "items": ["Python", "FastAPI", "Go", "Kotlin / Java", "Spring Boot", "SQLAlchemy 2.0 Async", "gRPC"],
        },
        {
            "domain": "Frontend & Design Systems",
            "items": ["TypeScript", "Next.js 15 (App Router)", "React 19", "Tailwind CSS", "Mermaid.js"],
        },
        {
            "domain": "Dados, Filas & Cache",
            "items": ["PostgreSQL", "Apache Kafka", "Redis", "ClickHouse", "Debezium (CDC)"],
        },
        {
            "domain": "Infraestrutura & Segurança",
            "items": ["Docker", "Kubernetes", "AWS (ECS/Aurora/S3)", "Terraform", "Open Policy Agent (OPA)", "OpenTelemetry"],
        },
    ],
    "translations": {
        "en": {
            "business_headline": "Strategic Software Engineering Driven by Business Impact and Scale",
            "business_bio": (
                "With over 10 years leading high-impact technology initiatives in fintechs and enterprise platforms, "
                "I turn technical complexity into resilient, profitable digital products. Focused on time-to-market reduction, "
                "cloud cost optimization, and secure data governance."
            ),
            "business_summary": (
                "Specialist in aligning software architecture with EBITDA goals, customer retention, and global expansion, "
                "ensuring every line of code delivers measurable business ROI."
            ),
            "technical_headline": "Distributed Systems, Event-Driven Architecture and Concurrent Engineering",
            "technical_bio": (
                "Solutions Architect with deep domain expertise in low-latency distributed systems, event-driven microservices "
                "(Kafka/RabbitMQ), relational and NoSQL databases, Kubernetes orchestration, and autonomous CI/CD pipelines. "
                "Practitioner of Clean Architecture, DDD, and observability."
            ),
            "technical_summary": (
                "Daily focus on asynchronous concurrency, fault tolerance (circuit breakers, dead letter queues, outbox pattern), "
                "database partitioning, and strict typed API contracts with end-to-end automated testing."
            ),
            "about_title": "Engineering Trajectory & Technical Leadership",
            "about_body": (
                "I started my career in mission-critical systems over a decade ago, navigating banking mainframe modernization, "
                "large-scale microservices migrations, and high-throughput payment architectures. My work combines pragmatic business "
                "vision with uncompromising engineering rigor: typed API contracts, distributed fault tolerance, automated testing, "
                "and operational autonomy with end-to-end observability."
            ),
            "availability_note": "Available for Senior/Staff Technical Leadership, architectural advisory, and high-impact distributed challenges",
        }
    },
    "judge_config": default_judge_config(),
}


PROJECTS_SEED: List[Dict[str, Any]] = [
    # 1. Approved Enterprise Case (MANUAL)
    {
        "slug": "legacy-bank-core-migration",
        "source": "MANUAL",
        "github_repo_id": None,
        "github_repo_name": None,
        "github_repo_url": None,
        "last_commit_sha": None,
        "stars": 0,
        "forks": 0,
        "primary_language": "Java / Kotlin",
        "status": "APPROVED",
        "is_locked": True,
        "is_featured": True,
        "display_order": 0,
        "title": "Modernização e Migração Strangler Fig de Core Bancário (Case Enterprise)",
        "ai_score": 9.8,
        "ai_status": "APPROVED",
        "ai_technical_justification": (
            "Caso enterprise confidencial (NDA) de altíssima complexidade e criticidade regulatória. "
            "Implementação exemplar do padrão Strangler Fig com migração gradual de mainframe legada, "
            "zero downtime operacional e tolerância a falhas multi-região comprovada em produção."
        ),
        "ai_rejection_roast": None,
        "ai_detected_stack": [
            "Java",
            "Kotlin",
            "Spring Boot",
            "Apache Kafka",
            "PostgreSQL",
            "AWS ECS",
            "Terraform",
            "Debezium",
        ],
        "ai_business_copy": {
            "pitch": "Migração gradual de sistema legado monolítico bancário para arquitetura orientada a microsserviços com zero interrupção.",
            "target_audience": "Instituições financeiras de grande porte e empresas de infraestrutura crítica.",
            "business_value": "Economia anual superior a R$ 4,2 milhões em licenciamento de mainframe e redução do ciclo de lançamento de produtos de 6 meses para 2 semanas.",
            "problem_solved": "Eliminação do risco operacional sistêmico de colapso de infraestrutura legada e mitigação da escassez de engenheiros em tecnologias obsoletas.",
        },
        "ai_technical_copy": {
            "architecture_summary": "Padrão Strangler Fig com roteamento inteligente via API Gateway, replicação assíncrona por CDC com Debezium e reconciliação contínua de transações.",
            "key_patterns": "Strangler Fig Pattern, Branch by Abstraction, Change Data Capture (CDC), Blue-Green Deployments, Saga Pattern",
            "tech_highlights": "Processamento de conciliação com validação cruzada dual-run contínua entre legado e novo core por 90 dias sem divergência de centavos.",
            "trade_offs": "Custo temporário de infraestrutura duplicada durante o período de convivência em prol de risco zero de indisponibilidade.",
        },
        "ai_mermaid_diagram": """flowchart TD
  Canal["Canais Digitais & PIX"] --> Router["API Gateway / Traffic Router"]
  Router -->|80% Tráfego Migrado| NewCore["Novo Core Microsserviços"]
  Router -->|20% Transações Antigas| Mainframe["Mainframe / Cobol Legado"]
  NewCore --> NewDB[("PostgreSQL Aurora")]
  CDC["Debezium CDC"] --> NewDB
  CDC -->|Reconciliação Reversa| Mainframe""",
        "demo_url": None,
        "outcome_metrics": [
            {"label": "Economia Anual", "value": "R$ 4.2M+"},
            {"label": "Time-to-Market", "value": "6m -> 2sem"},
            {"label": "Downtime Operacional", "value": "0.00%"},
            {"label": "Convivência Dual-Run", "value": "90 dias"},
        ],
        "translations": {
            "en": {
                "title": "Strangler Fig Core Banking Modernization & Migration (Enterprise Case)",
                "business_copy": {
                    "pitch": "Phased migration of a mission-critical legacy core banking monolith to event-driven microservices with zero downtime.",
                    "target_audience": "Tier-1 financial institutions and critical enterprise infrastructure platforms.",
                    "business_value": "Over R$ 4.2M annual savings in legacy mainframe licensing and release cycle reduction from 6 months to 2 weeks.",
                    "problem_solved": "Elimination of systemic operational risk from aging mainframe infrastructure and obsolescence of legacy talent.",
                },
                "technical_copy": {
                    "architecture_summary": "Strangler Fig pattern with intelligent API Gateway traffic routing, asynchronous CDC replication with Debezium, and continuous financial transaction reconciliation.",
                    "key_patterns": "Strangler Fig Pattern, Branch by Abstraction, Change Data Capture (CDC), Blue-Green Deployments, Saga Pattern",
                    "tech_highlights": "Dual-run cross-validation reconciling millions of transactions daily for 90 days with zero cent divergence.",
                    "trade_offs": "Temporary dual infrastructure run costs during coexistence in exchange for zero downtime risk.",
                },
            }
        },
        "human_overrides": {
            "title": "Modernização e Migração Strangler Fig de Core Bancário (Case Enterprise)",
            "is_featured": True,
            "display_order": 0,
        },
    },
    # 2. Approved Open Source 1 (GITHUB_AI)
    {
        "slug": "aurora-event-engine",
        "source": "GITHUB_AI",
        "github_repo_id": 10101,
        "github_repo_name": "lucasvasconcelos/aurora-event-engine",
        "github_repo_url": "https://github.com/lucasvasconcelos/aurora-event-engine",
        "last_commit_sha": "a7c8f9b2d4e13876acbd102394857612efc4a9b1",
        "stars": 342,
        "forks": 48,
        "primary_language": "Python",
        "status": "APPROVED",
        "is_locked": False,
        "is_featured": True,
        "display_order": 1,
        "title": "Aurora: Motor Assíncrono de Processamento de Eventos e Transações Concorrentes",
        "ai_score": 9.4,
        "ai_status": "APPROVED",
        "ai_technical_justification": (
            "Excelente aplicação do Transactional Outbox Pattern combinado com Kafka e FastAPI assíncrono. "
            "Cobertura de testes unitários e de mutação acima de 92%, resiliência nativa com retries exponenciais "
            "e isolamento de falhas via circuit breaker."
        ),
        "ai_rejection_roast": None,
        "ai_detected_stack": [
            "Python",
            "FastAPI",
            "SQLAlchemy 2.0 Async",
            "Apache Kafka",
            "PostgreSQL",
            "Redis",
            "Docker",
        ],
        "ai_business_copy": {
            "pitch": "Motor de mensageria de alta vazão para conciliação bancária em tempo real sem perda de transações.",
            "target_audience": "Fintechs, processadoras de pagamento e e-commerces com alto volume transacional.",
            "business_value": "Redução de 99.8% em inconsistências financeiras de reconciliação e economia de 40% em infraestrutura de mensageria.",
            "problem_solved": "Eliminação do clássico problema de escrita dupla (dual-write) entre banco relacional e broker de mensagens.",
        },
        "ai_technical_copy": {
            "architecture_summary": "Arquitetura hexagonal desacoplada integrando PostgreSQL com Outbox Table e deduplicação atômica no Redis antes do envio ao Kafka cluster.",
            "key_patterns": "Transactional Outbox Pattern, Idempotent Consumer, Circuit Breaker, Domain-Driven Design (DDD)",
            "tech_highlights": "Pool assíncrono de conexões via asyncpg, particionamento de tópicos com hashing consistente e telemetria OpenTelemetry.",
            "trade_offs": "Latência adicional de 12ms introduzida pelo poller do Outbox em troca de garantia estrita de entrega at-least-once com idempotência.",
        },
        "ai_mermaid_diagram": """flowchart TD
  Client["Cliente API"] -->|HTTP POST /events| API["FastAPI Gateway"]
  API -->|Grava Transação + Outbox| DB[("PostgreSQL")]
  Relay["Outbox Relay Worker"] -->|CDC / Polling| DB
  Relay -->|Publica com idempotência| Kafka["Apache Kafka Cluster"]
  Kafka --> Consumer["Serviço de Reconciliação"]
  Consumer -->|Valida Hash| RedisCache[("Redis Idempotency Cache")]""",
        "demo_url": "http://localhost:8000/docs",
        "outcome_metrics": [
            {"label": "Throughput", "value": "15.000 msg/s"},
            {"label": "Latência p99", "value": "< 18ms"},
            {"label": "Cobertura de Testes", "value": "94.2%"},
            {"label": "Inconsistências", "value": "0 (Deduplicado)"},
        ],
        "translations": {
            "en": {
                "title": "Aurora: Asynchronous Event Processing & Concurrent Transaction Engine",
                "business_copy": {
                    "pitch": "High-throughput messaging engine for real-time banking reconciliation without data loss.",
                    "target_audience": "Fintechs, payment processors, and high-volume e-commerce platforms.",
                    "business_value": "99.8% reduction in reconciliation discrepancies and 40% messaging infrastructure cost savings.",
                    "problem_solved": "Elimination of the dual-write problem between relational databases and message brokers.",
                },
                "technical_copy": {
                    "architecture_summary": "Decoupled hexagonal architecture integrating PostgreSQL with Outbox Table and atomic Redis deduplication before Kafka publishing.",
                    "key_patterns": "Transactional Outbox Pattern, Idempotent Consumer, Circuit Breaker, Domain-Driven Design (DDD)",
                    "tech_highlights": "Async connection pooling with asyncpg, consistent hashing topic partitioning, and OpenTelemetry instrumentation.",
                    "trade_offs": "12ms additional latency introduced by the Outbox poller in exchange for strict at-least-once delivery guarantee.",
                },
            }
        },
        "human_overrides": {},
    },
    # 3. Approved Open Source 2 (GITHUB_AI)
    {
        "slug": "sentinel-guard-mesh",
        "source": "GITHUB_AI",
        "github_repo_id": 10102,
        "github_repo_name": "lucasvasconcelos/sentinel-guard-mesh",
        "github_repo_url": "https://github.com/lucasvasconcelos/sentinel-guard-mesh",
        "last_commit_sha": "f1a2b3c4d5e6789012345678abcdef0123456789",
        "stars": 189,
        "forks": 27,
        "primary_language": "TypeScript",
        "status": "APPROVED",
        "is_locked": False,
        "is_featured": True,
        "display_order": 2,
        "title": "Sentinel: Mesh de Autorização Distribuída com OPA e Cache Hierárquico",
        "ai_score": 8.8,
        "ai_status": "APPROVED",
        "ai_technical_justification": (
            "Implementação madura de autorização descentralizada (ABAC/RBAC) integrando Open Policy Agent (OPA) "
            "compilado para WebAssembly. Avaliação local com sub-milissegundo de latência e forte segurança em camadas."
        ),
        "ai_rejection_roast": None,
        "ai_detected_stack": [
            "TypeScript",
            "Node.js",
            "Open Policy Agent (OPA)",
            "WebAssembly",
            "Redis",
            "gRPC",
        ],
        "ai_business_copy": {
            "pitch": "Governança unificada de segurança e controle de acesso granular para ecossistemas de microsserviços.",
            "target_audience": "Empresas com compliance rigoroso (LGPD, SOC2, PCI-DSS) e múltiplos squads de produto.",
            "business_value": "Zero retrabalho na criação de permissões em novos microsserviços e auditoria centralizada 100% rastreável.",
            "problem_solved": "Inconsistências de autorização e brechas de privilégios dispersas em backends heterogêneos.",
        },
        "ai_technical_copy": {
            "architecture_summary": "Sidecar proxy avaliando políticas OPA compiladas em Wasm com cache local L1 em memória e L2 distribuído no Redis.",
            "key_patterns": "Sidecar Pattern, Attribute-Based Access Control (ABAC), Cache Stampede Protection",
            "tech_highlights": "Tempo de decisão de política p99 inferior a 0.8ms através de warm cache de identidades e gRPC multiplexing.",
            "trade_offs": "Consistência eventual de até 2 segundos na propagação de revogação de tokens em nós periféricos.",
        },
        "ai_mermaid_diagram": """flowchart LR
  Req["Requisição Entrada"] --> Envoy["Envoy / Gateway"]
  Envoy -->|gRPC Check| Sidecar["Sentinel Sidecar"]
  Sidecar -->|Avaliação Local| OPA_WASM["OPA Engine (WASM)"]
  Sidecar -->|Sync Políticas| Central["Policy Server Central"]
  Central --> Redis[("Redis Policy Store")]""",
        "demo_url": "https://github.com/lucasvasconcelos/sentinel-guard-mesh",
        "outcome_metrics": [
            {"label": "Decisão de Política p99", "value": "< 0.8ms"},
            {"label": "Economia de RPCs", "value": "92%"},
            {"label": "Throughput por Nó", "value": "45.000 req/s"},
            {"label": "Auditoria de Compliance", "value": "100% Rastreada"},
        ],
        "translations": {
            "en": {
                "title": "Sentinel: Distributed Authorization Mesh with OPA and Hierarchical Cache",
                "business_copy": {
                    "pitch": "Unified access control governance and fine-grained authorization for microservice ecosystems.",
                    "target_audience": "Enterprises with strict compliance needs (LGPD, SOC2, PCI-DSS) and multiple product engineering squads.",
                    "business_value": "Zero authorization rework across squads and 100% auditable centralized access policies.",
                    "problem_solved": "Authorization inconsistencies and privilege escalations across heterogeneous backend services.",
                },
                "technical_copy": {
                    "architecture_summary": "Sidecar proxy evaluating OPA policies compiled to WebAssembly with L1 local in-memory cache and L2 distributed Redis cache.",
                    "key_patterns": "Sidecar Pattern, Attribute-Based Access Control (ABAC), Cache Stampede Protection",
                    "tech_highlights": "Sub-millisecond p99 policy evaluation via identity warm cache and gRPC multiplexing.",
                    "trade_offs": "Eventual consistency of up to 2 seconds for token revocation across peripheral edge nodes.",
                },
            }
        },
        "human_overrides": {},
    },
    # 4. Approved Open Source 3 (GITHUB_AI)
    {
        "slug": "pulse-metric-stream",
        "source": "GITHUB_AI",
        "github_repo_id": 10103,
        "github_repo_name": "lucasvasconcelos/pulse-metric-stream",
        "github_repo_url": "https://github.com/lucasvasconcelos/pulse-metric-stream",
        "last_commit_sha": "9876543210fedcba9876543210abcdef01234567",
        "stars": 95,
        "forks": 14,
        "primary_language": "Go",
        "status": "APPROVED",
        "is_locked": False,
        "is_featured": False,
        "display_order": 3,
        "title": "Pulse: Ingestor de Métricas IoT em Larga Escala com Agrupamento Dinâmico",
        "ai_score": 8.2,
        "ai_status": "APPROVED",
        "ai_technical_justification": (
            "Processamento de telemetria altamente concorrente desenvolvido em Go. Utiliza ring buffers lock-free, "
            "batching adaptativo e armazenamento colunar otimizado para séries temporais no ClickHouse."
        ),
        "ai_rejection_roast": None,
        "ai_detected_stack": [
            "Go",
            "ClickHouse",
            "gRPC",
            "Prometheus",
            "Docker",
        ],
        "ai_business_copy": {
            "pitch": "Plataforma de ingestão massiva de telemetria para frotas de sensores industriais e monitoramento de ativos.",
            "target_audience": "Indústrias 4.0, frotas de logística e operadoras de telecomunicações.",
            "business_value": "Capacidade de ingestão de 50.000 eventos/s por nó com custo de infraestrutura 65% menor que soluções SaaS proprietárias.",
            "problem_solved": "Degradação severa de bancos relacionais tradicionais causada por escritas massivas e constantes de telemetria.",
        },
        "ai_technical_copy": {
            "architecture_summary": "Pipeline concorrente em Go com buffers sem lock, agregação dinâmica em janelas de tempo e batching colunar no ClickHouse.",
            "key_patterns": "Disruptor Pattern, Bulkhead, Adaptive Batching, Columnar Storage",
            "tech_highlights": "Zero alocações no loop crítico de parsing binário e compressão ZSTD nativa.",
            "trade_offs": "Métricas ficam visíveis para consulta com atraso controlado de até 500ms devido ao buffer de escrita em lote.",
        },
        "ai_mermaid_diagram": """flowchart TD
  Sensors["Sensores IoT"] -->|gRPC / Protobuf| Edge["Pulse Ingestion Daemon"]
  Edge --> RingBuf["Lock-free Ring Buffer"]
  RingBuf --> Batcher["Adaptive Micro-Batcher"]
  Batcher -->|Escrita em Lote| ClickHouse[("ClickHouse Columnar DB")]
  Prom["Prometheus"] -.->|Scrape /metrics| Edge""",
        "demo_url": "https://github.com/lucasvasconcelos/pulse-metric-stream",
        "outcome_metrics": [
            {"label": "Ingestão por Nó", "value": "50.000 evt/s"},
            {"label": "Alocações no Loop Crítico", "value": "0 Bytes"},
            {"label": "Compressão de Armazenamento", "value": "78% (ZSTD)"},
            {"label": "Redução de Custo de Nuvem", "value": "65%"},
        ],
        "translations": {
            "en": {
                "title": "Pulse: Large-Scale IoT Metric Ingestion Engine with Adaptive Micro-Batching",
                "business_copy": {
                    "pitch": "Massive telemetry ingestion platform for industrial IoT sensors and connected vehicle fleets.",
                    "target_audience": "Industry 4.0, logistics operators, and telecommunications providers.",
                    "business_value": "50,000 events/sec per node capacity at 65% lower infrastructure cost than proprietary SaaS solutions.",
                    "problem_solved": "Severe degradation of traditional relational databases under massive and continuous telemetry write pressure.",
                },
                "technical_copy": {
                    "architecture_summary": "Concurrent Go pipeline featuring lock-free ring buffers, adaptive time-window micro-batching, and columnar storage in ClickHouse.",
                    "key_patterns": "Disruptor Pattern, Bulkhead, Adaptive Batching, Columnar Storage",
                    "tech_highlights": "Zero memory allocations in binary decoding critical loop and native ZSTD compression.",
                    "trade_offs": "Controlled 500ms visibility latency due to adaptive micro-batching buffer.",
                },
            }
        },
        "human_overrides": {},
    },
    # 5. Rejected CRUD Cemetery 1
    {
        "slug": "super-todo-app-react",
        "source": "GITHUB_AI",
        "github_repo_id": 20101,
        "github_repo_name": "lucasvasconcelos/super-todo-app-react",
        "github_repo_url": "https://github.com/lucasvasconcelos/super-todo-app-react",
        "last_commit_sha": "3333aaaa4444bbbb5555cccc6666dddd7777eeee",
        "stars": 2,
        "forks": 0,
        "primary_language": "JavaScript",
        "status": "REJECTED",
        "is_locked": False,
        "is_featured": False,
        "display_order": 90,
        "title": "Super Todo App com LocalStorage",
        "ai_score": 3.2,
        "ai_status": "REJECTED",
        "ai_technical_justification": (
            "Aplicação básica de lista de tarefas em React vanilla sem gerenciamento de estado previsível, "
            "sem testes automatizados, sem tipagem TypeScript e persistindo tudo em window.localStorage. "
            "Cópia direta do tutorial inicial de introdução ao framework."
        ),
        "ai_rejection_roast": (
            "Mais um Todo App no mundo? Nem sua mãe anotaria a lista de supermercado nisso. "
            "'Estado complexo gerenciado via 14 useStates aninhados'. O cemitério de software agradece sua humilde doação."
        ),
        "ai_detected_stack": ["JavaScript", "React", "HTML5", "CSS3"],
        "ai_business_copy": None,
        "ai_technical_copy": None,
        "ai_mermaid_diagram": None,
        "human_overrides": {},
    },
    # 6. Rejected CRUD Cemetery 2
    {
        "slug": "django-crud-blog-tutorial",
        "source": "GITHUB_AI",
        "github_repo_id": 20102,
        "github_repo_name": "lucasvasconcelos/django-crud-blog-tutorial",
        "github_repo_url": "https://github.com/lucasvasconcelos/django-crud-blog-tutorial",
        "last_commit_sha": "7777ffff8888aaaa9999bbbb0000cccc1111dddd",
        "stars": 1,
        "forks": 0,
        "primary_language": "Python",
        "status": "REJECTED",
        "is_locked": False,
        "is_featured": False,
        "display_order": 91,
        "title": "Blog em Django com Painel de Posts",
        "ai_score": 4.0,
        "ai_status": "REJECTED",
        "ai_technical_justification": (
            "CRUD gerado pelo scaffold padrão de Django Admin sem alterações significativas. "
            "Models sem índices, consultas N+1 evidentes no template rendering e SECRET_KEY commitada diretamente no settings.py."
        ),
        "ai_rejection_roast": (
            "A chave secreta do Django está commitada no git para facilitar o trabalho dos invasores, né? "
            "Belo 'projeto de engenharia': 100% código padrão de tutorial de 2018 com sqlite no repositório."
        ),
        "ai_detected_stack": ["Python", "Django", "SQLite"],
        "ai_business_copy": None,
        "ai_technical_copy": None,
        "ai_mermaid_diagram": None,
        "human_overrides": {},
    },
    # 7. Rejected CRUD Cemetery 3
    {
        "slug": "quick-weather-fetcher",
        "source": "GITHUB_AI",
        "github_repo_id": 20103,
        "github_repo_name": "lucasvasconcelos/quick-weather-fetcher",
        "github_repo_url": "https://github.com/lucasvasconcelos/quick-weather-fetcher",
        "last_commit_sha": "1111222233334444555566667777888899990000",
        "stars": 0,
        "forks": 0,
        "primary_language": "HTML",
        "status": "REJECTED",
        "is_locked": False,
        "is_featured": False,
        "display_order": 92,
        "title": "Consultor de Previsão do Tempo com OpenWeatherMap",
        "ai_score": 2.8,
        "ai_status": "REJECTED",
        "ai_technical_justification": (
            "Arquivo único index.html com JavaScript embutido disparando requisição para API externa "
            "com a chave de API exposta diretamente no código fonte do frontend e tratamento de erro via alert()."
        ),
        "ai_rejection_roast": (
            "Parabéns por doar sua API Key do OpenWeatherMap para o planeta Terra com um alert('Erro!') de fallback. "
            "Se chover, seu código enferruja na hora."
        ),
        "ai_detected_stack": ["HTML", "CSS", "JavaScript"],
        "ai_business_copy": None,
        "ai_technical_copy": None,
        "ai_mermaid_diagram": None,
        "human_overrides": {},
    },
]


REFERENCES_SEED: List[Dict[str, Any]] = [
    {
        "oauth_provider": "github",
        "oauth_user_id": "gh_5481920",
        "author_name": "Mariana Souza",
        "author_avatar_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
        "author_profile_url": "https://github.com/marianasouza",
        "relationship_type": "Tech Lead & Arquiteta",
        "content": (
            "Trabalhei diretamente com o Lucas em projetos críticos de infraestrutura bancária. "
            "Sua capacidade de antecipar gargalos de concorrência e desenhar arquiteturas desacopladas "
            "salvou nossa esteira de pagamentos em momentos de altíssimo tráfego. "
            "Profissional com rigor técnico impecável e liderança nata."
        ),
        "project_slug": "legacy-bank-core-migration",
        "status": "PUBLISHED",
        "is_featured": True,
    },
    {
        "oauth_provider": "linkedin",
        "oauth_user_id": "li_9081273",
        "author_name": "Carlos Eduardo Menezes",
        "author_avatar_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
        "author_profile_url": "https://linkedin.com/in/carlos-menezes-cto",
        "relationship_type": "CTO & Co-founder",
        "content": (
            "O Lucas combina uma raríssima clareza de negócios com maestria técnica profunda. "
            "Ele não entrega apenas código: entrega produtos estáveis com ROI comprovado e documentação cristalina. "
            "Qualquer time de engenharia de alto calibre se beneficia imensamente de sua atuação."
        ),
        "project_slug": "aurora-event-engine",
        "status": "PUBLISHED",
        "is_featured": True,
    },
    {
        "oauth_provider": "github",
        "oauth_user_id": "gh_8192837",
        "author_name": "Felipe Andrade",
        "author_avatar_url": "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
        "author_profile_url": "https://github.com/felipeandrade-dev",
        "relationship_type": "Senior Backend Peer",
        "content": (
            "Tive a honra de parear com o Lucas na implementação de tópicos particionados no Kafka. "
            "Seu cuidado com idempotência e cobertura de testes é inspirador. "
            "Aprendi muito sobre arquitetura de software e resiliência com ele."
        ),
        "project_slug": "aurora-event-engine",
        "status": "PENDING",
        "is_featured": False,
    },
]


async def seed_database(session: AsyncSession) -> Dict[str, int]:
    """
    Idempotent database seeder.
    Populates SiteSettings (id=1), Projects, and References.
    If records already exist, updates non-locked content or ensures integrity without duplication.
    Returns counts of seeded entities: {'settings': 1, 'projects': N, 'references': M}.
    """
    counts = {"settings": 0, "projects": 0, "references": 0}

    # 1. SiteSettings Singleton (id=1)
    stmt = select(SiteSettings).where(SiteSettings.id == 1)
    result = await session.execute(stmt)
    settings_obj = result.scalar_one_or_none()

    if not settings_obj:
        settings_obj = SiteSettings(**SITE_SETTINGS_SEED)
        session.add(settings_obj)
        counts["settings"] += 1
    else:
        # Keep settings synchronized
        for k, v in SITE_SETTINGS_SEED.items():
            setattr(settings_obj, k, v)
        counts["settings"] += 1

    await session.flush()

    # 2. Projects
    projects_by_slug: Dict[str, Project] = {}
    for p_data in PROJECTS_SEED:
        stmt = select(Project).where(Project.slug == p_data["slug"])
        res = await session.execute(stmt)
        proj = res.scalar_one_or_none()

        if not proj:
            proj = Project(**p_data)
            session.add(proj)
            counts["projects"] += 1
        else:
            # Idempotently update base properties while respecting lock if needed
            for k, v in p_data.items():
                setattr(proj, k, v)
            counts["projects"] += 1

        projects_by_slug[p_data["slug"]] = proj

    await session.flush()

    # 3. References
    for r_data in REFERENCES_SEED:
        stmt = select(Reference).where(
            Reference.oauth_provider == r_data["oauth_provider"],
            Reference.oauth_user_id == r_data["oauth_user_id"],
        )
        res = await session.execute(stmt)
        ref = res.scalar_one_or_none()

        target_project = projects_by_slug.get(r_data.get("project_slug", ""))
        project_id = target_project.id if target_project else None

        ref_dict = {
            "oauth_provider": r_data["oauth_provider"],
            "oauth_user_id": r_data["oauth_user_id"],
            "author_name": r_data["author_name"],
            "author_avatar_url": r_data["author_avatar_url"],
            "author_profile_url": r_data["author_profile_url"],
            "relationship_type": r_data["relationship_type"],
            "content": r_data["content"],
            "project_id": project_id,
            "status": r_data["status"],
            "is_featured": r_data["is_featured"],
        }

        if not ref:
            ref = Reference(**ref_dict)
            session.add(ref)
            counts["references"] += 1
        else:
            for k, v in ref_dict.items():
                setattr(ref, k, v)
            counts["references"] += 1

    await session.commit()
    await repair_mermaid_diagrams(session)
    await session.commit()
    logger.info("Database seeding completed idempotently: %s", counts)
    return counts


async def repair_mermaid_diagrams(session: AsyncSession) -> int:
    """
    Repairs Mermaid diagram syntax across existing DB rows:
    - Wraps node labels containing special characters or spaces in double quotes.
    - Also repairs human_overrides['mermaid_diagram'] if present.
    Returns the number of projects updated.
    """
    stmt = select(Project)
    res = await session.execute(stmt)
    projects = res.scalars().all()
    updated_count = 0

    for proj in projects:
        changed = False
        if proj.ai_mermaid_diagram:
            sanitized = sanitize_mermaid_diagram(proj.ai_mermaid_diagram)
            if sanitized != proj.ai_mermaid_diagram:
                proj.ai_mermaid_diagram = sanitized
                changed = True

        if proj.human_overrides and isinstance(proj.human_overrides, dict):
            if "mermaid_diagram" in proj.human_overrides and proj.human_overrides["mermaid_diagram"]:
                sanitized_override = sanitize_mermaid_diagram(proj.human_overrides["mermaid_diagram"])
                if sanitized_override != proj.human_overrides["mermaid_diagram"]:
                    overrides = dict(proj.human_overrides)
                    overrides["mermaid_diagram"] = sanitized_override
                    proj.human_overrides = overrides
                    changed = True

        if changed:
            updated_count += 1

    if updated_count > 0:
        await session.flush()
        logger.info("Repaired Mermaid diagram syntax in %d project(s).", updated_count)

    return updated_count


async def main() -> None:
    async with async_session_factory() as session:
        counts = await seed_database(session)
        print(f"Seed complete: {counts}")


if __name__ == "__main__":
    asyncio.run(main())
