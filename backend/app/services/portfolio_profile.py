from typing import Any

from app.models.site_settings import default_judge_config

OWNER_NAME = "Eduardo Oliveira da Silva"
OWNER_GITHUB_USERNAME = "najort1"
OWNER_GITHUB_URL = f"https://github.com/{OWNER_GITHUB_USERNAME}"
OWNER_AVATAR_URL = "https://avatars.githubusercontent.com/u/75071665?v=4"
OWNER_CV_URL = "/cv/eduardo-oliveira-da-silva-cv.pdf"

STACK_GROUPS = [
    {"domain": "Frontend", "items": ["React", "Angular", "TypeScript", "JavaScript"]},
    {"domain": "Backend e APIs", "items": ["Node.js", "Django", "Flask", "Java", "Spring Boot", "REST"]},
    {"domain": "Dados e infraestrutura", "items": ["PostgreSQL", "MySQL", "SQLite", "AWS"]},
    {"domain": "Automação e IA", "items": ["Python", "Selenium", "Ollama"]},
]

SITE_SETTINGS_SEED: dict[str, Any] = {
    "id": 1,
    "owner_name": OWNER_NAME,
    "owner_title": "Desenvolvedor Full Stack",
    "avatar_url": OWNER_AVATAR_URL,
    "github_url": OWNER_GITHUB_URL,
    "linkedin_url": "https://www.linkedin.com/in/eduardo-oliveira-naj/",
    "email": "eduardooliveirasilva9946@gmail.com",
    "business_headline": "Desenvolvimento full stack para produtos web e automações",
    "business_bio": (
        "Desenvolvo aplicações web, integrações e automações que ajudam a organizar processos. "
        "Na Proglogic, trabalhei no frontend e no backend de um ERP em Django. "
        "Também desenvolvo projetos independentes, de ferramentas para criar bots a integrações com modelos locais de IA."
    ),
    "business_summary": "Aplicações web, integrações e automações para fluxos de trabalho do dia a dia.",
    "technical_headline": "Interfaces web, APIs e automação",
    "technical_bio": (
        "Trabalho com React e Angular no frontend, e com Node.js, Django, Flask e Spring Boot no backend. "
        "Desenvolvo APIs REST, integrações e aplicações com bancos relacionais. "
        "Também estudo AWS e segurança de aplicações."
    ),
    "technical_summary": "React, Angular, Python, Node.js e Java, com foco em APIs REST e automação.",
    "about_title": "Formação e experiência",
    "about_body": (
        "Sou desenvolvedor full stack de Recife e curso Sistemas para Internet na UNICAP. "
        "Desde 2020, desenvolvo projetos independentes e automações. De agosto a dezembro de 2025, "
        "atuei na Proglogic com APIs REST e desenvolvimento frontend e backend de um ERP em Django. "
        "Minha formação inclui Desenvolvimento de Sistemas no PROPROFISSÃO do Instituto PROA, "
        "Desenvolvimento Web com Java no Senac e Data Science pela Alura e Oracle ONE."
    ),
    "location": "Recife, PE, Brasil",
    "availability_note": "Aberto a conversar sobre oportunidades e colaborações em desenvolvimento de software.",
    "cv_url": OWNER_CV_URL,
    "seo_description": (
        "Portfólio de Eduardo Oliveira da Silva, desenvolvedor full stack em Recife. "
        "Projetos com React, Angular, Django, Node.js, Spring Boot e automação."
    ),
    "seo_og_image": None,
    "seo_keywords": "Eduardo Oliveira da Silva, najort1, desenvolvedor full stack, Recife, React, Angular, Django, Node.js, Spring Boot, automação",
    "stack_groups": STACK_GROUPS,
    "translations": {
        "pt": {
            "about_trajectory_desc": "Projetos independentes desde 2020, experiência com ERP na Proglogic em 2025 e graduação na UNICAP desde 2026.",
            "about_challenges_desc": "Construção de aplicações web, integração de APIs e automação de tarefas.",
            "about_pillar_1_title": "Aplicações web",
            "about_pillar_1_desc": "Interfaces com React e Angular, conectadas a APIs REST.",
            "about_pillar_2_title": "Dados e serviços",
            "about_pillar_2_desc": "APIs e aplicações com Python, Node.js ou Java e bancos de dados relacionais.",
            "about_pillar_3_title": "Automação e IA",
            "about_pillar_3_desc": "Fluxos para bots, automação com Python e integrações com modelos locais via Ollama.",
        },
        "en": {
            "owner_title": "Full-Stack Developer",
            "business_headline": "Full-stack development for web products and automation",
            "business_bio": (
                "I build web applications, integrations, and tools that automate routine work. "
                "At Proglogic, I worked on the frontend and backend of a Django ERP. "
                "My independent projects range from bot-building tools to integrations with local AI models."
            ),
            "business_summary": "Web applications, integrations, and automation for everyday workflows.",
            "technical_headline": "Web interfaces, APIs, and automation",
            "technical_bio": (
                "I work with React and Angular on the frontend, and Node.js, Django, Flask, and Spring Boot on the backend. "
                "I develop REST APIs, integrations, and applications backed by relational databases. "
                "I also study AWS and application security."
            ),
            "technical_summary": "React, Angular, Python, Node.js, and Java, with a focus on REST APIs and automation.",
            "about_title": "Education and experience",
            "about_body": (
                "I am a full-stack developer from Recife and a student in the Internet Systems program at UNICAP. "
                "I have worked on independent projects and automation since 2020. From August to December 2025, "
                "I worked on REST APIs and frontend and backend development for a Django ERP at Proglogic. "
                "I also completed training in Systems Development at Instituto PROA, Java Web Development at Senac, "
                "and Data Science through Alura and Oracle ONE."
            ),
            "about_trajectory_desc": "Independent projects since 2020, ERP development at Proglogic in 2025, and studies at UNICAP since 2026.",
            "about_challenges_desc": "Building web applications, connecting APIs, and automating tasks.",
            "about_pillar_1_title": "Web applications",
            "about_pillar_1_desc": "React and Angular interfaces connected to REST APIs.",
            "about_pillar_2_title": "Data and services",
            "about_pillar_2_desc": "APIs and applications using Python, Node.js, or Java with relational databases.",
            "about_pillar_3_title": "Automation and AI",
            "about_pillar_3_desc": "Bot workflows, Python automation, and local model integrations using Ollama.",
            "location": "Recife, Brazil",
            "availability_note": "Open to conversations about software development opportunities and collaborations.",
            "stack_groups": [
                {"domain": domain, "items": group["items"]}
                for domain, group in zip(
                    ("Frontend", "Backend and APIs", "Data and infrastructure", "Automation and AI"),
                    STACK_GROUPS,
                    strict=True,
                )
            ],
        },
    },
    "judge_config": default_judge_config(),
}


PROJECTS_SEED: list[dict[str, Any]] = [
    {
        "slug": "TooManyBots",
        "github_repo_id": 1170290613,
        "primary_language": "TypeScript",
        "title": "TooManyBots",
        "detected_stack": ["Angular", "TypeScript", "Node.js", "Baileys"],
        "business_copy": {
            "pitch": "Editor visual para criar, simular e exportar fluxos de conversa para bots.",
            "problem_solved": "Permite desenhar e testar diálogos no navegador antes de executá-los em um canal de mensagens.",
        },
        "technical_copy": {
            "architecture_summary": "O editor em Angular modela o fluxo e exporta sua definição. O interpretador, em um repositório separado, executa os fluxos em Node.js, mantém estado de usuários e integra o WhatsApp via Baileys.",
            "key_patterns": "Editor visual, validação de fluxo, runtime modular, sessões por usuário",
            "tech_highlights": "O runtime está em github.com/najort1/TooManyBots_Interpreter.",
        },
        "mermaid_diagram": 'flowchart TD\nEditor["Editor Angular"] --> Flow["Fluxo exportado"]\nFlow --> Runtime["Interpretador Node.js"]\nRuntime --> Sessions["Sessões e estado"]\nRuntime --> WhatsApp["WhatsApp via Baileys"]',
        "translations": {"en": {
            "title": "TooManyBots",
            "business_copy": {
                "pitch": "A visual editor for creating, simulating, and exporting chatbot flows.",
                "problem_solved": "Design and test conversations in the browser before running them on a messaging channel.",
            },
            "technical_copy": {
                "architecture_summary": "The Angular editor models and exports the flow. A separate Node.js interpreter runs the flow, tracks user state, and connects to WhatsApp through Baileys.",
                "key_patterns": "Visual editing, flow validation, modular runtime, per-user sessions",
                "tech_highlights": "The runtime lives at github.com/najort1/TooManyBots_Interpreter.",
            },
        }},
    },
    {
        "slug": "chupe-bank",
        "github_repo_id": 903436012,
        "primary_language": "JavaScript",
        "title": "Chupe Bank",
        "detected_stack": ["Java", "Spring Boot", "React", "REST", "JWT"],
        "business_copy": {
            "pitch": "Aplicação full stack de um banco fictício, criada como projeto de estudo.",
            "problem_solved": "Explora fluxos como cadastro e login, consulta de conta, cartões e transferências simuladas.",
        },
        "technical_copy": {
            "architecture_summary": "O frontend em React consome APIs REST no Spring Boot. O backend separa controladores, serviços e repositórios, com autenticação por JWT.",
            "key_patterns": "API REST, autenticação por JWT, separação entre interface e backend",
        },
        "mermaid_diagram": 'flowchart TD\nBrowser["Interface React"] --> API["API REST Spring Boot"]\nAPI --> Auth["Autenticação JWT"]\nAPI --> Services["Serviços bancários"]\nServices --> Data["Repositórios"]',
        "translations": {"en": {
            "title": "Chupe Bank",
            "business_copy": {
                "pitch": "A full-stack learning project for a fictional bank.",
                "problem_solved": "Explores registration, login, account views, cards, and simulated transfers.",
            },
            "technical_copy": {
                "architecture_summary": "The React frontend calls Spring Boot REST APIs. The backend separates controllers, services, and repositories, and uses JWT authentication.",
                "key_patterns": "REST API, JWT authentication, separate frontend and backend",
            },
        }},
    },
    {
        "slug": "alexa-ollama",
        "github_repo_id": 980338500,
        "primary_language": "Python",
        "title": "Alexa + Ollama",
        "detected_stack": ["Python", "Flask", "Ollama", "SQLite"],
        "business_copy": {
            "pitch": "Protótipo que conecta conversas da Alexa a um modelo executado localmente via Ollama.",
            "problem_solved": "Explora respostas que levam em conta as interações anteriores de uma conversa.",
        },
        "technical_copy": {
            "architecture_summary": "Um serviço HTTP em Flask mantém o histórico por sessão e envia o contexto da conversa ao Ollama. O histórico pode ser persistido em SQLite.",
            "key_patterns": "Integração HTTP, histórico por sessão, inferência local",
        },
        "mermaid_diagram": 'flowchart TD\nAlexa["Alexa"] --> API["Serviço HTTP Flask"]\nAPI --> Model["Ollama"]\nAPI --> History["Histórico da sessão"]\nHistory --> SQLite[("SQLite")]',
        "translations": {"en": {
            "title": "Alexa + Ollama",
            "business_copy": {
                "pitch": "A prototype that connects Alexa conversations to a model running locally through Ollama.",
                "problem_solved": "Explores how to answer a request using earlier turns in the same conversation.",
            },
            "technical_copy": {
                "architecture_summary": "A Flask HTTP service tracks conversation history per session and sends context to Ollama. It can persist the history in SQLite.",
                "key_patterns": "HTTP integration, per-session history, local inference",
            },
        }},
    },
    {
        "slug": "projetoDemoDay",
        "github_repo_id": 842651797,
        "primary_language": "JavaScript",
        "stars": 2,
        "forks": 1,
        "title": "NuhCorre · Projeto Demo Day",
        "detected_stack": ["Java", "Spring Boot", "React", "Vite", "REST"],
        "business_copy": {
            "pitch": "Plataforma de vagas de emprego e oportunidades de formação, desenvolvida em equipe para o Demo Day.",
            "problem_solved": "Reúne oportunidades e oferece cadastro e painel para navegar pela plataforma.",
        },
        "technical_copy": {
            "architecture_summary": "As telas de cadastro e painel em React se integram às APIs do backend Java com Spring Boot, que organiza usuários, empresas e vagas.",
            "key_patterns": "Separação frontend e backend, API REST, modelagem de vagas e empresas",
        },
        "mermaid_diagram": 'flowchart TD\nUI["Cadastro e painel React"] --> API["API Spring Boot"]\nAPI --> Users["Usuários"]\nAPI --> Listings["Empresas e vagas"]',
        "translations": {"en": {
            "title": "NuhCorre · Demo Day Project",
            "business_copy": {
                "pitch": "A team-built Demo Day platform for job and training opportunities.",
                "problem_solved": "Gathers opportunities in one place and offers registration and a dashboard to browse them.",
            },
            "technical_copy": {
                "architecture_summary": "React registration and dashboard screens connect to a Java Spring Boot backend that manages users, companies, and job listings.",
                "key_patterns": "Separate frontend and backend, REST API, jobs and companies domain model",
            },
        }},
    },
    {
        "slug": "CHARADA-BOT",
        "github_repo_id": 853788628,
        "primary_language": "Python",
        "is_featured": False,
        "title": "Charada Bot",
        "detected_stack": ["Python", "Selenium"],
        "business_copy": {
            "pitch": "Automação que sugere palavras e interage com um jogo de adivinhação no navegador.",
            "problem_solved": "Restringe a lista de palavras possíveis com as pistas de cada tentativa.",
        },
        "technical_copy": {
            "architecture_summary": "O script em Python usa Selenium para enviar palpites e ler o retorno da página. Um filtro compara as pistas com uma lista de palavras.",
            "key_patterns": "Automação de navegador, filtragem de palavras por restrições",
        },
        "mermaid_diagram": 'flowchart TD\nInput["Lista de palavras"] --> Filter["Filtro pelas pistas"]\nFilter --> Guess["Palpite via Selenium"]\nGuess --> Feedback["Retorno do jogo"]\nFeedback --> Filter',
        "translations": {"en": {
            "title": "Charada Bot",
            "business_copy": {
                "pitch": "Automation that suggests words and interacts with a browser-based guessing game.",
                "problem_solved": "Narrows the candidate words using the clues returned after each guess.",
            },
            "technical_copy": {
                "architecture_summary": "A Python script uses Selenium to submit guesses and read the page. A filter compares the clues against a word list.",
                "key_patterns": "Browser automation, constraint-based word filtering",
            },
        }},
    },
]
