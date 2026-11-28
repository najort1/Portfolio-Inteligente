import { LocaleMode } from "./types";

export type DictionaryKey =
  | "hero.portfolio_label"
  | "hero.business_intro"
  | "hero.technical_intro"
  | "hero.project_preview"
  | "hero.preview_view"
  | "hero.open_case"
  | "project_detail.intro_label"
  | "project_detail.perspective_label"
  | "project_detail.story_problem"
  | "project_detail.story_decision"
  | "project_detail.story_result"
  | "project_detail.evidence"
  | "project_detail.empty_story"
  | "nav.brand"
  | "nav.home"
  | "nav.projects"
  | "nav.about"
  | "nav.stack"
  | "nav.contact"
  | "nav.cemetery"
  | "nav.references"
  | "nav.admin"
  | "nav.terminal"
  | "persona.business"
  | "persona.business_full"
  | "persona.technical"
  | "persona.technical_full"
  | "persona.business_active"
  | "persona.technical_active"
  | "persona.toggle_prefix"
  | "hero.status"
  | "hero.summary_business"
  | "hero.summary_technical"
  | "hero.cta_projects"
  | "hero.cta_cv"
  | "hero.cta_contact"
  | "hero.online_status"
  | "hero.specs_location_label"
  | "hero.specs_location_value"
  | "hero.specs_stack_label"
  | "hero.specs_stack_value"
  | "hero.specs_arch_label"
  | "hero.specs_arch_value"
  | "about.section_tag"
  | "about.title_default"
  | "about.body_default"
  | "about.trajectory_title"
  | "about.trajectory_desc"
  | "about.pillars_title"
  | "about.pillar_1_title"
  | "about.pillar_1_desc"
  | "about.pillar_2_title"
  | "about.pillar_2_desc"
  | "about.pillar_3_title"
  | "about.pillar_3_desc"
  | "about.challenges_title"
  | "about.challenges_desc"
  | "stack.section_tag"
  | "stack.title"
  | "stack.subtitle"
  | "stack.backend"
  | "stack.frontend"
  | "stack.data"
  | "stack.infra_security"
  | "projects.section_tag"
  | "projects.title"
  | "projects.subtitle"
  | "projects.filter_active"
  | "projects.clear_filter"
  | "projects.cemetery_link"
  | "projects.empty_title"
  | "projects.empty_desc"
  | "projects.empty_btn"
  | "projects.case_enterprise"
  | "projects.open_source"
  | "projects.score_prefix"
  | "projects.view_details"
  | "projects.view_demo"
  | "projects.view_repo"
  | "projects.stars"
  | "projects.forks"
  | "cover.architecture_preview"
  | "cover.stack_topology"
  | "cover.single_node"
  | "cover.diagram_alt"
  | "cover.stack_alt"
  | "cover.single_alt"
  | "cover.technologies_of"
  | "project_detail.back"
  | "project_detail.not_found_title"
  | "project_detail.not_found_desc"
  | "project_detail.not_found_btn"
  | "project_detail.case_enterprise"
  | "project_detail.open_source"
  | "project_detail.status"
  | "project_detail.score_ai"
  | "project_detail.github_repo"
  | "project_detail.live_demo"
  | "project_detail.commit"
  | "project_detail.analysis_tag"
  | "project_detail.analysis_title"
  | "project_detail.case_study_tag"
  | "project_detail.step_problem"
  | "project_detail.step_architecture"
  | "project_detail.step_metrics"
  | "project_detail.pitch"
  | "project_detail.problem_solved"
  | "project_detail.business_value"
  | "project_detail.target_audience"
  | "project_detail.architecture_summary"
  | "project_detail.trade_offs"
  | "project_detail.key_patterns"
  | "project_detail.tech_highlights"
  | "project_detail.diagram_tag"
  | "project_detail.diagram_title"
  | "project_detail.detected_stack"
  | "project_detail.linked_refs_tag"
  | "project_detail.linked_refs_title"
  | "project_detail.linked_refs_subtitle"
  | "project_detail.recommend_btn"
  | "project_detail.no_refs"
  | "project_detail.first_ref_cta"
  | "contact.section_tag"
  | "contact.title"
  | "contact.subtitle"
  | "contact.direct_email_label"
  | "contact.copy_email_btn"
  | "contact.email_copied"
  | "contact.social_profiles"
  | "contact.form_title"
  | "contact.name_label"
  | "contact.name_placeholder"
  | "contact.email_label"
  | "contact.email_placeholder"
  | "contact.message_label"
  | "contact.message_placeholder"
  | "contact.submit_btn"
  | "contact.submitting"
  | "contact.success_msg"
  | "contact.error_msg"
  | "cemetery.section_tag"
  | "cemetery.title"
  | "cemetery.subtitle"
  | "cemetery.criteria_1"
  | "cemetery.criteria_2"
  | "cemetery.criteria_3"
  | "cemetery.rejected_count"
  | "cemetery.sort_by"
  | "cemetery.empty_title"
  | "cemetery.empty_desc"
  | "cemetery.justification_title"
  | "cemetery.roast_title"
  | "cemetery.view_repo"
  | "cemetery.teaser_tag"
  | "cemetery.teaser_title"
  | "cemetery.teaser_desc"
  | "cemetery.teaser_cta"
  | "references.section_tag"
  | "references.title"
  | "references.subtitle"
  | "references.leave_btn"
  | "references.empty_title"
  | "references.empty_desc"
  | "references.empty_cta"
  | "references.verified"
  | "footer.rights"
  | "footer.desc";

export const DICTIONARY: Record<LocaleMode, Record<DictionaryKey, string>> = {
  pt: {
    "hero.portfolio_label": "Portfólio de engenharia",
    "hero.business_intro": "Projetos de software e os problemas que eles resolvem.",
    "hero.technical_intro": "Arquitetura de software e as decisões por trás dos projetos.",
    "hero.project_preview": "Projeto em destaque",
    "hero.preview_view": "Perspectiva do projeto em destaque",
    "hero.open_case": "Abrir estudo de caso",
    "project_detail.intro_label": "Estudo de caso",
    "project_detail.perspective_label": "Modo de leitura",
    "project_detail.story_problem": "O problema",
    "project_detail.story_decision": "A decisão",
    "project_detail.story_result": "O resultado",
    "project_detail.evidence": "Evidências e links",
    "project_detail.empty_story": "Este projeto ainda não tem um estudo de caso detalhado.",

    "nav.brand": "Portfólio Autônomo",
    "nav.home": "Início",
    "nav.projects": "Projetos",
    "nav.about": "Sobre",
    "nav.stack": "Stack",
    "nav.contact": "Contato",
    "nav.cemetery": "Cemitério CRUD",
    "nav.references": "Recomendações",
    "nav.admin": "Admin",
    "nav.terminal": "Terminal",

    "persona.business": "Negócio",
    "persona.business_full": "Visão de Negócio",
    "persona.technical": "Técnica",
    "persona.technical_full": "Visão Técnica",
    "persona.business_active": "VISÃO DE NEGÓCIO ATIVA",
    "persona.technical_active": "VISÃO TÉCNICA ATIVA",
    "persona.toggle_prefix": "Alternar para",

    "hero.status": "AUTONOMOUS ENGINE v2.0 • FASTAPI + NEXT.JS 15",
    "hero.summary_business": "Sumário Estratégico de Valor",
    "hero.summary_technical": "Sumário de Arquitetura & SLA",
    "hero.cta_projects": "Ver Projetos",
    "hero.cta_cv": "Baixar CV",
    "hero.cta_contact": "Contato",
    "hero.online_status": "ENGENHARIA DISPONÍVEL",
    "hero.specs_location_label": "Localização:",
    "hero.specs_location_value": "São Paulo, BR (UTC-3)",
    "hero.specs_stack_label": "Core Stack:",
    "hero.specs_stack_value": "Go • Python • TS • Rust",
    "hero.specs_arch_label": "Arquitetura:",
    "hero.specs_arch_value": "Distribuída • Resiliente",

    "about.section_tag": "// 02. TRAJETORIA_E_FILOSOFIA",
    "about.title_default": "Engenharia de Software Orientada a Resiliência e Impacto",
    "about.body_default":
      "Atuo na concepção e evolução de sistemas distribuídos de alta vazão, combinando rigor arquitetural, observabilidade profunda e alinhamento estratégico com o negócio. Especialista em decomposição de monólitos legados, pipelines orientados a eventos e design de microsserviços autônomos com tolerância a falhas comprovada.",
    "about.trajectory_title": "Trajetória Profissional",
    "about.trajectory_desc":
      "Mais de uma década construindo plataformas que processam milhões de transações diárias com garantias de latência p99 < 15ms e alta disponibilidade contínua.",
    "about.pillars_title": "Pilares de Atuação",
    "about.pillar_1_title": "Sistemas Distribuídos & Event-Driven",
    "about.pillar_1_desc": "Arquiteturas com Apache Kafka, RabbitMQ e streaming out-of-order com garantias de idempotência estrita.",
    "about.pillar_2_title": "Design Orientado ao Domínio (DDD)",
    "about.pillar_2_desc": "Fronteiras de contexto bem definidas, isolamento transacional e desacoplamento que viabilizam evolução ágil.",
    "about.pillar_3_title": "Resiliência & Zero-Downtime",
    "about.pillar_3_desc": "Padrões Circuit Breaker, Retries exponenciais, Dead Letter Queues e migrações de banco sem interrupção.",
    "about.challenges_title": "Desafios Buscados",
    "about.challenges_desc":
      "Liderança técnica e arquitetura de soluções em produtos de escala crítica, migrações estratégicas para cloud nativa e engenharia autônoma assistida por IA.",

    "stack.section_tag": "// 03. MAPA_DE_COMPETENCIAS_POR_DOMINIO",
    "stack.title": "Stack Tecnológica & Especialidades",
    "stack.subtitle": "Domínios de maestria técnica organizados por responsabilidade de engenharia.",
    "stack.backend": "Backend & Concorrência",
    "stack.frontend": "Frontend & Interfaces",
    "stack.data": "Dados & Mensageria",
    "stack.infra_security": "Infraestrutura & Cloud",

    "projects.section_tag": "// 04. PROJETOS_DE_ENGENHARIA_E_CASES",
    "projects.title": "Projetos Aprovados em Destaque",
    "projects.subtitle": "Avaliados rigorosamente pelo Juiz de Arquitetura Autônomo com nota de aprovação ≥ 7.0/10.",
    "projects.filter_active": "Filtro ativo:",
    "projects.clear_filter": "Limpar filtro",
    "projects.cemetery_link": "Cemitério de CRUD →",
    "projects.empty_title": "Nenhum projeto encontrado",
    "projects.empty_desc": "Nenhum projeto corresponde ao filtro de tecnologia selecionado.",
    "projects.empty_btn": "Limpar Filtro de Tecnologia",
    "projects.case_enterprise": "CASE ENTERPRISE",
    "projects.open_source": "OPEN SOURCE",
    "projects.score_prefix": "Score",
    "projects.view_details": "Ver Arquitetura",
    "projects.view_demo": "Live Demo",
    "projects.view_repo": "GitHub",
    "projects.stars": "estrelas",
    "projects.forks": "forks",
    "cover.architecture_preview": "Preview de Arquitetura",
    "cover.stack_topology": "Topologia de Tecnologias",
    "cover.single_node": "Visão do Sistema",
    "cover.diagram_alt": "Diagrama de arquitetura do projeto",
    "cover.stack_alt": "Topologia de tecnologias do projeto",
    "cover.single_alt": "Visão do sistema do projeto",
    "cover.technologies_of": "Tecnologias de",

    "project_detail.back": "Voltar para Todos os Projetos",
    "project_detail.not_found_title": "Projeto Não Encontrado",
    "project_detail.not_found_desc": "O projeto solicitado não foi localizado no catálogo ou ainda não foi aprovado pelo Juiz de Arquitetura.",
    "project_detail.not_found_btn": "Voltar para o Portfólio",
    "project_detail.case_enterprise": "CASE ENTERPRISE (NDA/MANUAL)",
    "project_detail.open_source": "OPEN SOURCE (GITHUB_AI)",
    "project_detail.status": "Status:",
    "project_detail.score_ai": "Score Juiz IA:",
    "project_detail.github_repo": "Repositório GitHub",
    "project_detail.live_demo": "Live Demo",
    "project_detail.commit": "commit:",
    "project_detail.analysis_tag": "// ESPECIFICACAO_EM_DUAS_PERSPECTIVAS",
    "project_detail.analysis_title": "Análise do Projeto",
    "project_detail.case_study_tag": "// CASE_STUDY_ESTRUTURADO",
    "project_detail.step_problem": "1. Problema de Negócio & Desafio",
    "project_detail.step_architecture": "2. Decisões Técnicas & Arquitetura",
    "project_detail.step_metrics": "3. Resultados & Métricas de Impacto",
    "project_detail.pitch": "Pitch Executivo",
    "project_detail.problem_solved": "Problema Resolvido",
    "project_detail.business_value": "Valor de Negócio Gerado",
    "project_detail.target_audience": "Público-Alvo",
    "project_detail.architecture_summary": "Sumário de Arquitetura",
    "project_detail.trade_offs": "Trade-offs & Decisões",
    "project_detail.key_patterns": "Padrões-Chave de Engenharia",
    "project_detail.tech_highlights": "Destaques Técnicos & Desempenho",
    "project_detail.diagram_tag": "// DIAGRAMA_DE_FLUXO_E_COMPONENTES",
    "project_detail.diagram_title": "Diagrama de Arquitetura do Sistema",
    "project_detail.detected_stack": "Stack Tecnológica & Ferramentas Detectadas",
    "project_detail.linked_refs_tag": "// AVALIACOES_VINCULADAS",
    "project_detail.linked_refs_title": "Recomendações Ligadas a Este Projeto",
    "project_detail.linked_refs_subtitle": "Depoimentos de colaboradores que atuaram ou revisaram esta entrega técnica.",
    "project_detail.recommend_btn": "Recomendar Este Projeto",
    "project_detail.no_refs": "Ainda não há recomendações específicas vinculadas a este projeto.",
    "project_detail.first_ref_cta": "Seja o primeiro a deixar um depoimento →",

    "contact.section_tag": "// 05. CANAIS_DE_COMUNICACAO",
    "contact.title": "Vamos Conversar sobre Engenharia & Oportunidades",
    "contact.subtitle": "Disponível para posições sênior/staff, consultoria de arquitetura e projetos de alto impacto.",
    "contact.direct_email_label": "E-mail Direto",
    "contact.copy_email_btn": "Copiar E-mail",
    "contact.email_copied": "E-mail Copiado!",
    "contact.social_profiles": "Perfis Profissionais",
    "contact.form_title": "Envie uma Mensagem Direta",
    "contact.name_label": "Nome Completo *",
    "contact.name_placeholder": "Seu nome ou organização",
    "contact.email_label": "E-mail de Contato *",
    "contact.email_placeholder": "seu.email@empresa.com",
    "contact.message_label": "Mensagem *",
    "contact.message_placeholder": "Descreva o projeto, desafio técnico ou proposta de atuação...",
    "contact.submit_btn": "Enviar Mensagem",
    "contact.submitting": "Enviando...",
    "contact.success_msg": "Mensagem enviada com sucesso! Retornarei em breve.",
    "contact.error_msg": "Ocorreu um erro ao enviar a mensagem. Tente novamente ou use o e-mail direto.",

    "cemetery.section_tag": "// MEMORIAL_DOS_REPOSITORIOS_COMUNS",
    "cemetery.title": "Cemitério de CRUD",
    "cemetery.subtitle":
      "Aqui jazem os repositórios que não atingiram a nota de corte mínima (Score ≥ 7.0/10) definida pelo Juiz de Arquitetura Autônomo. Projetos de tutoriais, clones genéricos e código sem complexidade arquitetural descansam em paz neste memorial.",
    "cemetery.criteria_1": "Critério de Rejeição: Score < 7.0/10",
    "cemetery.criteria_2": "Avaliação 100% Autônoma por IA",
    "cemetery.criteria_3": "Total no Memorial:",
    "cemetery.rejected_count": "Repositórios Rejeitados",
    "cemetery.sort_by": "Ordenado por data de avaliação",
    "cemetery.empty_title": "O Cemitério está Vazio",
    "cemetery.empty_desc": "Nenhum repositório foi rejeitado até o momento ou a sincronização do Juiz ainda não foi executada.",
    "cemetery.justification_title": "Justificativa Técnica do Juiz",
    "cemetery.roast_title": "O Roast do Juiz IA",
    "cemetery.view_repo": "Ver Repo",
    "cemetery.teaser_tag": "// 06. CEMITERIO_DE_CRUD • IA REJEITADOS",
    "cemetery.teaser_title": "O Cemitério de CRUD",
    "cemetery.teaser_desc":
      "Repositórios comuns, clones genéricos e código sem complexidade arquitetural foram sumariamente rejeitados pelo Juiz de IA com roasts bem-humorados e justificativas técnicas objetivas.",
    "cemetery.teaser_cta": "Visitar Cemitério",

    "references.section_tag": "// 07. RECOMENDACOES_AUDITADAS",
    "references.title": "Recomendações & Depoimentos Técnicos",
    "references.subtitle": "Depoimentos auditados de engenheiros, tech leads e gestores autenticados via OAuth.",
    "references.leave_btn": "Deixar Recomendação",
    "references.empty_title": "Nenhum depoimento publicado ainda",
    "references.empty_desc": "Autentique-se com sua conta GitHub ou LinkedIn para registrar a primeira recomendação técnica.",
    "references.empty_cta": "Deixar recomendação agora →",
    "references.verified": "Verificado",

    "footer.rights": "Todos os direitos reservados.",
    "footer.desc": "Portfólio de Engenharia de Software Autônomo construído com Next.js 15, FastAPI e Tailwind CSS.",
  },

  en: {
    "hero.portfolio_label": "Engineering portfolio",
    "hero.business_intro": "Software projects and the problems they solve.",
    "hero.technical_intro": "Software architecture and the decisions behind each project.",
    "hero.project_preview": "Featured project",
    "hero.preview_view": "Featured project perspective",
    "hero.open_case": "Open case study",
    "project_detail.intro_label": "Case study",
    "project_detail.perspective_label": "Reading perspective",
    "project_detail.story_problem": "The problem",
    "project_detail.story_decision": "The decision",
    "project_detail.story_result": "The outcome",
    "project_detail.evidence": "Evidence and links",
    "project_detail.empty_story": "A detailed case study is not available for this project yet.",

    "nav.brand": "Autonomous Portfolio",
    "nav.home": "Home",
    "nav.projects": "Projects",
    "nav.about": "About",
    "nav.stack": "Stack",
    "nav.contact": "Contact",
    "nav.cemetery": "CRUD Cemetery",
    "nav.references": "Recommendations",
    "nav.admin": "Admin",
    "nav.terminal": "Terminal",

    "persona.business": "Business",
    "persona.business_full": "Business Perspective",
    "persona.technical": "Technical",
    "persona.technical_full": "Technical Perspective",
    "persona.business_active": "BUSINESS PERSPECTIVE ACTIVE",
    "persona.technical_active": "TECHNICAL PERSPECTIVE ACTIVE",
    "persona.toggle_prefix": "Switch to",

    "hero.status": "AUTONOMOUS ENGINE v2.0 • FASTAPI + NEXT.JS 15",
    "hero.summary_business": "Strategic Value Summary",
    "hero.summary_technical": "Architecture & SLA Summary",
    "hero.cta_projects": "View Projects",
    "hero.cta_cv": "Download CV",
    "hero.cta_contact": "Contact",
    "hero.online_status": "ENGINEERING AVAILABLE",
    "hero.specs_location_label": "Location:",
    "hero.specs_location_value": "São Paulo, Brazil (UTC-3)",
    "hero.specs_stack_label": "Core Stack:",
    "hero.specs_stack_value": "Go • Python • TS • Rust",
    "hero.specs_arch_label": "Architecture:",
    "hero.specs_arch_value": "Distributed • Resilient",

    "about.section_tag": "// 02. TRAJECTORY_AND_PHILOSOPHY",
    "about.title_default": "Software Engineering Driven by Resilience and Real Impact",
    "about.body_default":
      "Designing and scaling distributed systems of high throughput, pairing rigorous architectural patterns, deep observability, and tight domain-driven alignment. Specialized in legacy monolith decomposition, event-driven streaming pipelines, and fault-tolerant microservices.",
    "about.trajectory_title": "Professional Trajectory",
    "about.trajectory_desc":
      "Over a decade architecting and deploying systems processing millions of daily operations with p99 latency guarantees < 15ms and uninterrupted uptime.",
    "about.pillars_title": "Engineering Pillars",
    "about.pillar_1_title": "Distributed & Event-Driven Systems",
    "about.pillar_1_desc": "Architectures with Apache Kafka, RabbitMQ, and out-of-order streaming with strict idempotency semantics.",
    "about.pillar_2_title": "Domain-Driven Design (DDD)",
    "about.pillar_2_desc": "Rigorous bounded contexts, transactional isolation, and decoupling that empower agile delivery without architectural drift.",
    "about.pillar_3_title": "Resilience & Zero-Downtime",
    "about.pillar_3_desc": "Circuit Breakers, exponential backoff retries, Dead Letter Queues, and zero-downtime database schema migrations.",
    "about.challenges_title": "Target Challenges",
    "about.challenges_desc":
      "Staff/Principal technical leadership, cloud-native modernization of mission-critical systems, and autonomous engineering powered by verified AI.",

    "stack.section_tag": "// 03. COMPETENCY_MAP_BY_DOMAIN",
    "stack.title": "Technology Stack & Core Competencies",
    "stack.subtitle": "Technical mastery domains grouped strictly by engineering responsibility.",
    "stack.backend": "Backend & Concurrency",
    "stack.frontend": "Frontend & Interfaces",
    "stack.data": "Data & Messaging",
    "stack.infra_security": "Infrastructure & Cloud",

    "projects.section_tag": "// 04. ENGINEERING_PROJECTS_AND_CASES",
    "projects.title": "Featured & Approved Projects",
    "projects.subtitle": "Strictly audited by the Autonomous AI Architecture Judge with approval score ≥ 7.0/10.",
    "projects.filter_active": "Active filter:",
    "projects.clear_filter": "Clear filter",
    "projects.cemetery_link": "CRUD Cemetery →",
    "projects.empty_title": "No projects found",
    "projects.empty_desc": "No project matches the selected technology filter.",
    "projects.empty_btn": "Clear Tech Filter",
    "projects.case_enterprise": "ENTERPRISE CASE",
    "projects.open_source": "OPEN SOURCE",
    "projects.score_prefix": "Score",
    "projects.view_details": "View Architecture",
    "projects.view_demo": "Live Demo",
    "projects.view_repo": "GitHub",
    "projects.stars": "stars",
    "projects.forks": "forks",
    "cover.architecture_preview": "Architecture Preview",
    "cover.stack_topology": "Technology Topology",
    "cover.single_node": "System View",
    "cover.diagram_alt": "Project architecture diagram",
    "cover.stack_alt": "Project technology topology",
    "cover.single_alt": "Project system view",
    "cover.technologies_of": "Technologies for",

    "project_detail.back": "Back to All Projects",
    "project_detail.not_found_title": "Project Not Found",
    "project_detail.not_found_desc": "The requested project could not be found in the catalog or has not yet been approved by the Architecture Judge.",
    "project_detail.not_found_btn": "Return to Portfolio",
    "project_detail.case_enterprise": "ENTERPRISE CASE (NDA/MANUAL)",
    "project_detail.open_source": "OPEN SOURCE (GITHUB_AI)",
    "project_detail.status": "Status:",
    "project_detail.score_ai": "AI Judge Score:",
    "project_detail.github_repo": "GitHub Repository",
    "project_detail.live_demo": "Live Demo",
    "project_detail.commit": "commit:",
    "project_detail.analysis_tag": "// DUAL_PERSPECTIVE_SPECIFICATION",
    "project_detail.analysis_title": "Project Deep Dive",
    "project_detail.case_study_tag": "// STRUCTURED_CASE_STUDY",
    "project_detail.step_problem": "1. Business Problem & Challenge",
    "project_detail.step_architecture": "2. Technical Decisions & Architecture",
    "project_detail.step_metrics": "3. Concrete Outcomes & Metrics",
    "project_detail.pitch": "Executive Pitch",
    "project_detail.problem_solved": "Problem Solved",
    "project_detail.business_value": "Business Value Generated",
    "project_detail.target_audience": "Target Audience",
    "project_detail.architecture_summary": "Architecture Summary",
    "project_detail.trade_offs": "Trade-offs & Decisions",
    "project_detail.key_patterns": "Key Engineering Patterns",
    "project_detail.tech_highlights": "Technical Highlights & Performance",
    "project_detail.diagram_tag": "// SYSTEM_ARCHITECTURE_DIAGRAM",
    "project_detail.diagram_title": "System Architecture Flow",
    "project_detail.detected_stack": "Detected Tech Stack & Tooling",
    "project_detail.linked_refs_tag": "// LINKED_RECOMMENDATIONS",
    "project_detail.linked_refs_title": "Project Recommendations",
    "project_detail.linked_refs_subtitle": "Testimonials from engineers, leads, and stakeholders who verified this delivery.",
    "project_detail.recommend_btn": "Recommend this Project",
    "project_detail.no_refs": "No recommendations linked to this project yet.",
    "project_detail.first_ref_cta": "Be the first to leave a testimonial →",

    "contact.section_tag": "// 05. DIRECT_COMMUNICATION_CHANNELS",
    "contact.title": "Let's Discuss Engineering & Opportunities",
    "contact.subtitle": "Available for Staff/Principal engineering roles, architectural advisory, and high-impact systems.",
    "contact.direct_email_label": "Direct Email",
    "contact.copy_email_btn": "Copy Email",
    "contact.email_copied": "Email Copied!",
    "contact.social_profiles": "Professional Profiles",
    "contact.form_title": "Send a Direct Message",
    "contact.name_label": "Full Name *",
    "contact.name_placeholder": "Your name or organization",
    "contact.email_label": "Contact Email *",
    "contact.email_placeholder": "your.email@company.com",
    "contact.message_label": "Message *",
    "contact.message_placeholder": "Outline your project, technical challenge, or opportunity...",
    "contact.submit_btn": "Send Message",
    "contact.submitting": "Sending...",
    "contact.success_msg": "Message sent successfully! I will get back to you shortly.",
    "contact.error_msg": "An error occurred while sending the message. Please try again or reach out via direct email.",

    "cemetery.section_tag": "// MEMORIAL_OF_COMMONPLACE_REPOSITORIES",
    "cemetery.title": "The CRUD Cemetery",
    "cemetery.subtitle":
      "Here lie repositories that failed to meet the minimum approval cutoff (Score ≥ 7.0/10) established by the Autonomous AI Architecture Judge. Generic tutorial clones and projects lacking real architectural depth rest in peace here.",
    "cemetery.criteria_1": "Rejection Cutoff: Score < 7.0/10",
    "cemetery.criteria_2": "100% Autonomous AI Evaluation",
    "cemetery.criteria_3": "Total in Memorial:",
    "cemetery.rejected_count": "Rejected Repositories",
    "cemetery.sort_by": "Sorted by evaluation date",
    "cemetery.empty_title": "The Cemetery is Empty",
    "cemetery.empty_desc": "No repositories have been rejected yet or the Judge sync has not run.",
    "cemetery.justification_title": "Judge Technical Justification",
    "cemetery.roast_title": "The AI Judge Roast",
    "cemetery.view_repo": "View Repo",
    "cemetery.teaser_tag": "// 06. CRUD_CEMETERY • AI REJECTED",
    "cemetery.teaser_title": "The CRUD Cemetery",
    "cemetery.teaser_desc":
      "Commonplace repositories and generic code lacking architectural complexity were summarily rejected by the AI Judge with witty roasts and objective technical justifications.",
    "cemetery.teaser_cta": "Visit Cemetery",

    "references.section_tag": "// 07. AUDITED_TESTIMONIALS",
    "references.title": "Technical Recommendations & Testimonials",
    "references.subtitle": "Audited evaluations from peers, technical leads, and engineering managers verified via OAuth.",
    "references.leave_btn": "Leave Recommendation",
    "references.empty_title": "No recommendations published yet",
    "references.empty_desc": "Authenticate with your GitHub or LinkedIn account to submit the first technical review.",
    "references.empty_cta": "Leave a recommendation now →",
    "references.verified": "Verified",

    "footer.rights": "All rights reserved.",
    "footer.desc": "Autonomous Software Engineering Portfolio built with Next.js 15, FastAPI, and Tailwind CSS.",
  },
};

/**
 * Returns localized text from translations object if locale is 'en', otherwise returns base string.
 */
export function localized(
  base: string | null | undefined,
  translations: Record<string, any> | null | undefined,
  field: string,
  currentLocale: LocaleMode = "pt"
): string {
  if (currentLocale === "en" && translations?.en?.[field]) {
    const val = translations.en[field];
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }
  return base || "";
}
