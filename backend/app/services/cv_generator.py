import os
from pathlib import Path
from typing import Dict, Any, List, Optional, Union

from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    HRFlowable,
    KeepTogether,
)

from app.services.seed import SITE_SETTINGS_SEED, PROJECTS_SEED, REFERENCES_SEED


def build_cv_pdf(output_path: str, lang: str = "pt") -> str:
    """
    Generates a clean, ATS-friendly single-column CV PDF in PT or EN.
    Uses standard typography, explicit section headers, and semantic layout.
    """
    output_dir = Path(output_path).parent
    output_dir.mkdir(parents=True, exist_ok=True)

    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36,
    )

    styles = getSampleStyleSheet()

    # Custom styles for clean, high-readability ATS output
    title_style = ParagraphStyle(
        "CVTitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0f172a"),
        alignment=0,
    )

    subtitle_style = ParagraphStyle(
        "CVSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=11,
        leading=15,
        textColor=colors.HexColor("#2563eb"),
        alignment=0,
    )

    contact_style = ParagraphStyle(
        "CVContact",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#475569"),
        alignment=0,
    )

    section_header_style = ParagraphStyle(
        "CVSectionHeader",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#0f172a"),
        spaceBefore=8,
        spaceAfter=2,
    )

    body_style = ParagraphStyle(
        "CVBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#1e293b"),
    )

    bold_label_style = ParagraphStyle(
        "CVBoldLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#0f172a"),
    )

    bullet_style = ParagraphStyle(
        "CVBullet",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#334155"),
        leftIndent=12,
        firstLineIndent=-8,
        spaceAfter=2,
    )

    is_en = lang.lower() == "en"
    settings = SITE_SETTINGS_SEED
    t = settings.get("translations", {}).get("en", {}) if is_en else {}

    owner_name = settings["owner_name"]
    owner_title = t.get("owner_title", settings["owner_title"])
    location = settings.get("location", "São Paulo, Brasil")
    email = settings.get("email", "contato@lucasvasconcelos.dev")
    github_url = settings.get("github_url", "https://github.com/lucasvasconcelos")
    linkedin_url = settings.get("linkedin_url", "https://linkedin.com/in/lucasvasconcelos")

    summary_text = t.get("technical_bio", settings["technical_bio"])

    story = []

    # 1. Header (Name, Title, Contact Info)
    story.append(Paragraph(owner_name, title_style))
    story.append(Spacer(1, 2))
    story.append(Paragraph(owner_title, subtitle_style))
    story.append(Spacer(1, 3))

    contact_line = f"{location} &nbsp;|&nbsp; {email} &nbsp;|&nbsp; {github_url} &nbsp;|&nbsp; {linkedin_url}"
    story.append(Paragraph(contact_line, contact_style))
    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#cbd5e1"), spaceAfter=6))

    # 2. Executive Summary
    section_summary_title = "Executive Summary" if is_en else "Resumo Profissional"
    story.append(Paragraph(section_summary_title.upper(), section_header_style))
    story.append(Paragraph(summary_text, body_style))
    story.append(Spacer(1, 6))

    # 3. Core Technical Skills / Stack by Domain
    section_stack_title = "Technical Skills & Architecture Stack" if is_en else "Competências Técnicas & Stack de Arquitetura"
    story.append(Paragraph(section_stack_title.upper(), section_header_style))

    stack_groups = settings.get("stack_groups", [])
    for group in stack_groups:
        domain = group.get("domain", "")
        items_str = ", ".join(group.get("items", []))
        story.append(
            Paragraph(
                f"<b>{domain}:</b> {items_str}",
                body_style,
            )
        )
    story.append(Spacer(1, 6))

    # 4. Featured Engineering Projects & Case Studies
    section_projects_title = "Featured Engineering Case Studies" if is_en else "Casos de Engenharia & Projetos em Destaque"
    story.append(Paragraph(section_projects_title.upper(), section_header_style))

    approved_projects = [p for p in PROJECTS_SEED if p.get("status") == "APPROVED"]
    for proj in approved_projects:
        p_trans = proj.get("translations", {}).get("en", {}) if is_en else {}
        p_title = p_trans.get("title", proj.get("title"))
        p_tech = ", ".join(proj.get("ai_detected_stack", []))

        b_copy = p_trans.get("business_copy") or proj.get("ai_business_copy") or {}
        t_copy = p_trans.get("technical_copy") or proj.get("ai_technical_copy") or {}

        metrics = proj.get("outcome_metrics", [])
        metrics_str = " &nbsp;|&nbsp; ".join([f"<b>{m['label']}:</b> {m['value']}" for m in metrics])

        proj_flow = []
        proj_flow.append(Spacer(1, 3))
        proj_flow.append(Paragraph(f"<b>{p_title}</b>", bold_label_style))
        proj_flow.append(Paragraph(f"<i>Stack: {p_tech}</i>", contact_style))

        if metrics_str:
            proj_flow.append(Paragraph(f"• <b>Impact:</b> {metrics_str}" if is_en else f"• <b>Métricas de Impacto:</b> {metrics_str}", bullet_style))

        if b_copy.get("problem_solved"):
            prob_label = "Problem Solved" if is_en else "Problema Resolvido"
            proj_flow.append(Paragraph(f"• <b>{prob_label}:</b> {b_copy['problem_solved']}", bullet_style))

        if t_copy.get("architecture_summary"):
            arch_label = "Architecture & Patterns" if is_en else "Arquitetura & Padrões"
            proj_flow.append(Paragraph(f"• <b>{arch_label}:</b> {t_copy['architecture_summary']}", bullet_style))

        if b_copy.get("business_value"):
            res_label = "Key Outcome" if is_en else "Resultado de Negócio"
            proj_flow.append(Paragraph(f"• <b>{res_label}:</b> {b_copy['business_value']}", bullet_style))

        story.append(KeepTogether(proj_flow))

    story.append(Spacer(1, 6))

    # 5. Peer Recommendations & References
    section_ref_title = "Peer Recommendations & Social Proof" if is_en else "Recomendações Técnicas de Pares"
    story.append(Paragraph(section_ref_title.upper(), section_header_style))

    for ref in REFERENCES_SEED[:2]:  # Top 2 references
        author = ref.get("author_name", "")
        rel = ref.get("relationship_type", "")
        content = ref.get("content", "")
        story.append(
            Paragraph(
                f'• <i>"{content}"</i> — <b>{author}</b> ({rel})',
                bullet_style,
            )
        )

    doc.build(story)
    return str(output_path)


def generate_all_cvs(output_dir: Optional[str | Path] = None) -> Dict[str, str]:
    """
    Generates both PT-BR and EN versions of the ATS-friendly CV.
    Defaults to frontend/public/cv/ when output_dir is not provided.
    """
    if output_dir is None:
        base_dir = Path(__file__).resolve().parent.parent.parent.parent
        cv_dir = base_dir / "frontend" / "public" / "cv"
    else:
        cv_dir = Path(output_dir)

    cv_dir.mkdir(parents=True, exist_ok=True)

    pt_path = str(cv_dir / "lucas-vasconcelos-cv-pt.pdf")
    en_path = str(cv_dir / "lucas-vasconcelos-cv-en.pdf")

    build_cv_pdf(pt_path, lang="pt")
    build_cv_pdf(en_path, lang="en")

    return {"pt": pt_path, "en": en_path}


if __name__ == "__main__":
    result = generate_all_cvs()
    print("Generated CVs:", result)
