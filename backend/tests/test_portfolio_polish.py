import os
from pathlib import Path
import pytest
from httpx import ASGITransport, AsyncClient

from app.config import settings
from app.core.security import create_access_token
from app.main import app
from app.services.cv_generator import generate_all_cvs


@pytest.mark.asyncio
async def test_public_site_settings_exposes_polish_and_i18n_fields():
    """Proves that /api/public/site-settings exposes about_*, cv_url, stack_groups, and translations."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/api/public/site-settings")
        assert resp.status_code == 200
        data = resp.json()

        assert "about_title" in data
        assert "about_body" in data
        assert "location" in data
        assert "cv_url" in data
        assert data["cv_url"] == "/cv/lucas-vasconcelos-cv-pt.pdf"
        assert "stack_groups" in data
        assert isinstance(data["stack_groups"], list)
        assert len(data["stack_groups"]) >= 3
        assert "translations" in data
        assert "en" in data["translations"]
        assert "business_headline" in data["translations"]["en"]


@pytest.mark.asyncio
async def test_public_projects_exposes_case_study_fields():
    """Proves that approved public projects include outcome_metrics, demo_url, and translations."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/api/public/projects")
        assert resp.status_code == 200
        projects = resp.json()
        assert len(projects) > 0

        for p in projects:
            assert "outcome_metrics" in p
            assert isinstance(p["outcome_metrics"], list)
            assert "translations" in p
            assert "demo_url" in p

        # Check legacy-bank-core-migration has outcome metrics
        mig = next((p for p in projects if p["slug"] == "legacy-bank-core-migration"), None)
        assert mig is not None
        assert len(mig["outcome_metrics"]) > 0
        assert "en" in mig["translations"]
        assert "title" in mig["translations"]["en"]


@pytest.mark.asyncio
async def test_contact_form_genuine_submission_persists_new_message():
    """Proves that genuine contact form submission (without honeypot) creates a NEW message with 201."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        payload = {
            "name": "Mariana Tech Lead",
            "email": "mariana@tech.com",
            "message": "Olá Lucas, vimos seu case de Stranglers e queremos convidá-lo para liderar nossa arquitetura.",
        }
        resp = await ac.post("/api/public/contact", json=payload)
        assert resp.status_code == 201
        data = resp.json()
        assert data["ok"] is True
        assert "id" in data


@pytest.mark.asyncio
async def test_contact_form_honeypot_silently_returns_200_without_persisting():
    """Proves that honeypot submission (website filled) returns 200 OK without persisting."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Admin login to record message count before
        admin_token = create_access_token({
            "sub": str(settings.ADMIN_GITHUB_ID),
            "id": str(settings.ADMIN_GITHUB_ID),
            "username": "lucasvasconcelos",
            "role": "admin",
            "oauth_provider": "github",
            "oauth_user_id": str(settings.ADMIN_GITHUB_ID),
        })

        resp_list1 = await ac.get("/api/admin/contact-messages", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp_list1.status_code == 200
        count_before = len(resp_list1.json())

        # 2. Spam payload with honeypot website filled
        spam_payload = {
            "name": "Crypto Spammer",
            "email": "spam@crypto.xyz",
            "message": "Earn 1000% returns guaranteed click here now!",
            "website": "http://spambot-link.ru",
        }
        resp_post = await ac.post("/api/public/contact", json=spam_payload)
        assert resp_post.status_code == 200
        assert resp_post.json()["ok"] is True

        # 3. Message count must be unchanged (spam was NOT persisted)
        resp_list2 = await ac.get("/api/admin/contact-messages", headers={"Authorization": f"Bearer {admin_token}"})
        assert resp_list2.status_code == 200
        count_after = len(resp_list2.json())
        assert count_after == count_before


@pytest.mark.asyncio
async def test_contact_messages_never_leak_on_public_surfaces():
    """Proves that contact_messages are strictly private and never exposed on public GET endpoints."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Public GET /api/public/contact must be 405 Method Not Allowed
        resp_get = await ac.get("/api/public/contact")
        assert resp_get.status_code == 405

        # Check other public endpoints do not contain contact messages
        resp_set = await ac.get("/api/public/site-settings")
        assert "contact_messages" not in resp_set.text
        assert "Crypto Spammer" not in resp_set.text


@pytest.mark.asyncio
async def test_admin_contact_messages_requires_admin_and_lifecycle():
    """Proves admin contact lifecycle: list, patch status, delete, and non-admin 401/403 rejection."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # 1. Anonymous rejected
        resp_anon = await ac.get("/api/admin/contact-messages")
        assert resp_anon.status_code == 401

        # 2. Guest user rejected (403)
        guest_token = create_access_token({
            "sub": "guest_123",
            "id": "guest_123",
            "username": "guest-user",
            "role": "guest",
            "oauth_provider": "github",
            "oauth_user_id": "guest_123",
        })
        resp_guest = await ac.get(
            "/api/admin/contact-messages",
            headers={"Authorization": f"Bearer {guest_token}"},
        )
        assert resp_guest.status_code == 403

        # 3. Create a genuine message
        post_resp = await ac.post(
            "/api/public/contact",
            json={"name": "Recrutador Senior", "email": "rec@firm.com", "message": "Proposta para Head de Arquitetura."},
        )
        assert post_resp.status_code == 201
        msg_id = post_resp.json()["id"]

        # 4. Admin lists messages
        admin_token = create_access_token({
            "sub": str(settings.ADMIN_GITHUB_ID),
            "id": str(settings.ADMIN_GITHUB_ID),
            "username": "lucasvasconcelos",
            "role": "admin",
            "oauth_provider": "github",
            "oauth_user_id": str(settings.ADMIN_GITHUB_ID),
        })
        resp_admin = await ac.get(
            "/api/admin/contact-messages",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert resp_admin.status_code == 200
        msgs = resp_admin.json()
        target = next((m for m in msgs if m["id"] == msg_id), None)
        assert target is not None
        assert target["status"] == "NEW"

        # 5. Admin updates status to READ
        patch_resp = await ac.patch(
            f"/api/admin/contact-messages/{msg_id}",
            json={"status": "READ"},
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert patch_resp.status_code == 200
        assert patch_resp.json()["status"] == "READ"

        # 6. Admin deletes message
        del_resp = await ac.delete(
            f"/api/admin/contact-messages/{msg_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
        )
        assert del_resp.status_code == 200
        assert del_resp.json()["ok"] is True


@pytest.mark.asyncio
async def test_security_headers_present_on_all_responses():
    """Proves that security headers (nosniff, DENY, strict-origin, CSP, Permissions-Policy) are present on responses."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/health")
        assert resp.status_code == 200

        headers = resp.headers
        assert headers.get("X-Content-Type-Options") == "nosniff"
        assert headers.get("X-Frame-Options") == "DENY"
        assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
        assert "geolocation=()" in headers.get("Permissions-Policy", "")
        assert "default-src 'self'" in headers.get("Content-Security-Policy", "")


@pytest.mark.asyncio
async def test_security_headers_hsts_in_production(monkeypatch):
    """Proves that Strict-Transport-Security header is attached when ENVIRONMENT == 'production'."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        resp = await ac.get("/health")
        assert resp.status_code == 200
        assert "max-age=63072000" in resp.headers.get("Strict-Transport-Security", "")


def test_cv_pdf_files_generated_and_valid():
    """Proves that both PT and EN CV PDFs are generated on disk and are valid PDF files."""
    result = generate_all_cvs()
    pt_path = Path(result["pt"])
    en_path = Path(result["en"])

    assert pt_path.exists()
    assert en_path.exists()
    assert pt_path.stat().st_size > 1000
    assert en_path.stat().st_size > 1000

    # Check PDF magic bytes (%PDF)
    with open(pt_path, "rb") as f:
        header = f.read(4)
        assert header == b"%PDF"
    with open(en_path, "rb") as f:
        header = f.read(4)
        assert header == b"%PDF"
