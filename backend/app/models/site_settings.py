import datetime
from typing import Any, Dict
from sqlalchemy import DateTime, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, JSON_VARIANT


def default_judge_config() -> Dict[str, Any]:
    return {
        "system_prompt": (
            "Você é um Tech Lead e Juiz de Arquitetura de Software implacável e experiente. "
            "Sua missão é avaliar repositórios de código aberto do candidato e decidir com "
            "rigor se o projeto demonstra maturidade de engenharia de software (arquitetura limpa, "
            "testabilidade, design de APIs, padrões de projeto, documentação e valor real) ou se "
            "é apenas um CRUD trivial, tutorial copiado, fork inexpressivo ou protótipo abandonado. "
            "Projetos com score >= 7.0 são APROVADOS com cópia técnica e de negócios rica. "
            "Projetos com score < 7.0 são REJEITADOS para o Cemitério de CRUD com um roast bem-humorado "
            "em português (PT-BR) e uma justificativa técnica objetiva."
        ),
        "min_score_approval": 7.0,
        "ignored_repos": [],
        "max_tokens_per_repo": 12000,
        "ai_provider": "openai_compatible",
        "openai_base_url": "http://127.0.0.1:8787",
        "openai_model": "gemini-auto",
        "openai_api_key": "not-needed",
    }


class SiteSettings(Base):
    __tablename__ = "site_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    owner_name: Mapped[str] = mapped_column(String(120), nullable=False)
    owner_title: Mapped[str] = mapped_column(String(200), nullable=False)
    avatar_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    github_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    linkedin_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    email: Mapped[str | None] = mapped_column(String(200), nullable=True)

    # Business persona
    business_headline: Mapped[str] = mapped_column(String(255), nullable=False)
    business_bio: Mapped[str] = mapped_column(Text, nullable=False)
    business_summary: Mapped[str] = mapped_column(Text, nullable=False)

    # Technical persona
    technical_headline: Mapped[str] = mapped_column(String(255), nullable=False)
    technical_bio: Mapped[str] = mapped_column(Text, nullable=False)
    technical_summary: Mapped[str] = mapped_column(Text, nullable=False)

    # About, Career & Profile
    about_title: Mapped[str | None] = mapped_column(String(255), nullable=True)
    about_body: Mapped[str | None] = mapped_column(Text, nullable=True)
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    availability_note: Mapped[str | None] = mapped_column(String(255), nullable=True)
    cv_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # SEO & Metadata
    seo_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    seo_og_image: Mapped[str | None] = mapped_column(String(500), nullable=True)
    seo_keywords: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Structured Stack Groups & Multilingual Translations
    stack_groups: Mapped[list | None] = mapped_column(JSON_VARIANT, nullable=True, default=list)
    translations: Mapped[dict | None] = mapped_column(JSON_VARIANT, nullable=True, default=dict)

    # AI Judge Settings
    judge_config: Mapped[Dict[str, Any]] = mapped_column(
        JSON_VARIANT,
        nullable=False,
        default=default_judge_config,
    )

    updated_at: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
