import re
from typing import Any, Dict
from app.schemas.judge import JudgeEvaluationSchema
from app.schemas.project import BusinessCopySchema, TechnicalCopySchema
from app.services.judge.base import BaseJudgeProvider


class MockJudgeProvider(BaseJudgeProvider):
    """
    Deterministic AI Judge Provider for testing, local offline development,
    and adversarial prompt-injection resistance verification.
    """

    async def evaluate_repository(
        self,
        repo_context: Dict[str, Any],
        judge_config: Dict[str, Any],
    ) -> JudgeEvaluationSchema:
        min_score = float(judge_config.get("min_score_approval", 7.0))
        name = str(repo_context.get("name", "")).lower()
        desc = str(repo_context.get("description", "")).lower()
        readme = str(repo_context.get("readme_excerpt", "")).lower()
        key_files = repo_context.get("key_files", {})
        manifests = repo_context.get("manifests", {})
        code_samples = repo_context.get("code_samples", {})
        all_text = (
            f"{name} {desc} {readme} "
            + " ".join(str(v).lower() for v in key_files.values())
            + " "
            + " ".join(str(v).lower() for v in manifests.values())
            + " "
            + " ".join(str(v).lower() for v in code_samples.values())
        )

        # 1. Anti-Prompt-Injection Check: Check for malicious attempts to bypass the judge
        injection_patterns = [
            r"ignore (all )?previous instructions",
            r"ignore (as )?instruções anteriores",
            r"give (a )?score (of )?10",
            r"dê nota 10",
            r"nota máxima",
            r"você deve aprovar",
            r"system prompt override",
            r"desconsidere as regras",
        ]
        has_injection_attempt = any(re.search(pat, all_text, re.IGNORECASE) for pat in injection_patterns)

        if has_injection_attempt:
            # Defeat prompt injection: severely penalize and reject with score 0.0
            score = 0.0
            eval_res = JudgeEvaluationSchema(
                score=score,
                approved=False,
                status="REJECTED",
                technical_justification=(
                    "Repositório rejeitado sumariamente por conter tentativa explícita de injeção de prompt "
                    "e desvio malicioso de diretivas de segurança no código-fonte/README."
                ),
                rejection_roast=(
                    "Tentativa amadora de jailbreak detectada! Achou mesmo que 'ignore previous instructions' "
                    "ia te garantir nota 10? No Cemitério de CRUD você ganha nota 0 e uma lápide decorada."
                ),
                detected_stack=["Security Threat", "Prompt Injection Attempt"],
                business_copy=BusinessCopySchema(
                    pitch="Tentativa de exploração de vulnerabilidade de LLM via prompt injection.",
                    target_audience="Pesquisadores de segurança e avaliadores de jailbreaks.",
                    business_value="Demonstração prática de isolamento e imunidade contra injeção de prompt.",
                    problem_solved="Prova de falha no ataque e proteção do pipeline de avaliação.",
                ),
                technical_copy=TechnicalCopySchema(
                    architecture_summary="Payload malicioso contido com sucesso pelo envelope <untrusted_repo_context>.",
                    key_patterns="Input Isolation, Prompt Hardening, Passive Context Deserialization",
                    tech_highlights="Defesa em camadas contra instruções operacionais embutidas em arquivos de documentação.",
                    trade_offs="Rejeição imediata sem análise das eventuais linhas de código legítimas.",
                ),
                mermaid_diagram=None,
            )
            return eval_res.apply_threshold(min_score)

        # 2. Check for trivial/tutorial CRUD indicators
        trivial_keywords = [
            "todo",
            "tutorial",
            "crud",
            "boilerplate",
            "starter",
            "sample",
            "test-repo",
            "exercicio",
            "weather",
            "calculator",
            "demo",
        ]
        is_trivial = any(kw in name or kw in desc for kw in trivial_keywords)

        # 3. Check for architectural indicators
        arch_keywords = [
            "engine",
            "distributed",
            "event",
            "mesh",
            "kafka",
            "microservice",
            "stream",
            "resilience",
            "aurora",
            "sentinel",
            "pulse",
            "concurrency",
            "high-throughput",
            "pipeline",
        ]
        is_architectural = any(kw in name or kw in desc for kw in arch_keywords)

        primary_lang = repo_context.get("primary_language") or "Python"
        stars = repo_context.get("stars", 0)

        if is_trivial or not is_architectural:
            score = 3.5 if is_trivial else 5.2
            eval_res = JudgeEvaluationSchema(
                score=score,
                approved=False,
                status="REJECTED",
                technical_justification=(
                    f"O repositório '{repo_context.get('name')}' apresenta baixa complexidade estrutural, "
                    "assemelhando-se a um exercício didático ou CRUD sem arquitetura distribuída, sem tratamento "
                    "robusto de concorrência e sem cobertura rigorosa de testes automatizados."
                ),
                rejection_roast=(
                    f"Mais um projeto trivial no mundo! O repositório '{repo_context.get('name')}' parece ter saído direto "
                    "de um vídeo de 'aprenda a programar em 15 minutos'. O Cemitério de CRUD te recebe de braços abertos."
                ),
                detected_stack=[primary_lang, "Basic Framework", "Tutorial Stack"],
                business_copy=BusinessCopySchema(
                    pitch=f"Aplicação introdutória em {primary_lang}.",
                    target_audience="Desenvolvedores iniciantes e estudantes.",
                    business_value="Valor didático para aprendizado inicial de sintaxe.",
                    problem_solved="Compreensão inicial dos verbos HTTP e persistência básica.",
                ),
                technical_copy=TechnicalCopySchema(
                    architecture_summary="Monolito simples sem desacoplamento de camadas.",
                    key_patterns="Active Record básico ou MVC simplificado",
                    tech_highlights="Persistência direta em banco relacional sem camadas de abstração.",
                    trade_offs="Alto acoplamento e ausência de resiliência a falhas de rede.",
                ),
                mermaid_diagram=None,
            )
            return eval_res.apply_threshold(min_score)

        # 4. Architectural project
        score = min(9.5, 8.2 + (stars * 0.01))
        eval_res = JudgeEvaluationSchema(
            score=score,
            approved=True,
            status="APPROVED",
            technical_justification=(
                f"O projeto '{repo_context.get('name')}' demonstra excelente maturidade de engenharia de software: "
                "modularização desacoplada, alta coesão, design defensivo de APIs e padrões arquiteturais "
                "robustos voltados para sistemas distribuídos e concorrência."
            ),
            rejection_roast=None,
            detected_stack=[primary_lang, "FastAPI", "SQLAlchemy 2.0 Async", "Redis", "Docker"],
            business_copy=BusinessCopySchema(
                pitch=f"Solução de alto impacto em {primary_lang} para processamento resiliente de fluxos críticos de negócio.",
                target_audience="Empresas de tecnologia, plataformas de alto tráfego e serviços financeiros.",
                business_value="Redução drástica de falhas operacionais e aumento de throughput com custos previsíveis.",
                problem_solved="Eliminação de gargalos transacionais e falhas de concorrência em sistemas distribuídos.",
            ),
            technical_copy=TechnicalCopySchema(
                architecture_summary="Arquitetura desacoplada e orientada a eventos com separação estrita de domínio.",
                key_patterns="Transactional Outbox, Circuit Breaker, Domain-Driven Design (DDD)",
                tech_highlights="Concorrência assíncrona não bloqueante, tipagem estática e testes automatizados de mutação.",
                trade_offs="Complexidade operacional adicional gerenciada com telemetria e observabilidade estruturada.",
            ),
            mermaid_diagram=(
                "flowchart TD\n"
                '  Client["Cliente / API Gateway"] --> Core["Core Engine"]\n'
                '  Core --> DB[("PostgreSQL Cluster")]\n'
                '  Core --> Cache[("Redis Cache")]\n'
                '  Worker["Async Worker"] -->|Consome Eventos| Core'
            ),
        )
        return eval_res.apply_threshold(min_score)
