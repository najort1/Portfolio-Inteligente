from pathlib import Path
import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import create_access_token
from app.models.project import Project
from app.services.cv_generator import PUBLIC_CV, generate_all_cvs


@pytest.mark.asyncio
async def test_public_site_settings_exposes_polish_and_i18n_fields(client: AsyncClient):
    """Proves that /api/public/site-settings exposes about_*, cv_url, stack_groups, and translations."""
    resp = await client.get("/api/public/site-settings")
    assert resp.status_code == 200
    data = resp.json()

    assert "about_title" in data
    assert "about_body" in data
    assert "location" in data
    assert "cv_url" in data
    assert data["cv_url"] == "/cv/eduardo-oliveira-da-silva-cv.pdf"
    assert "stack_groups" in data
    assert isinstance(data["stack_groups"], list)
    assert len(data["stack_groups"]) >= 3
    assert "translations" in data
    assert "en" in data["translations"]
    assert "business_headline" in data["translations"]["en"]


@pytest.mark.asyncio
async def test_public_projects_exposes_case_study_fields(client: AsyncClient, seeded_session: AsyncSession):
    """Proves that approved public projects include outcome_metrics, demo_url, and translations."""
    project = await seeded_session.scalar(select(Project).where(Project.slug == "TooManyBots"))
    metrics = [{"label": "Fixture label", "value": "Fixture value"}]
    project.outcome_metrics = metrics
    await seeded_session.commit()

    resp = await client.get("/api/public/projects")
    assert resp.status_code == 200
    projects = resp.json()
    assert len(projects) > 0

    for p in projects:
        assert "outcome_metrics" in p
        assert isinstance(p["outcome_metrics"], list)
        assert "translations" in p
        assert "demo_url" in p

    case = next(p for p in projects if p["slug"] == "TooManyBots")
    assert case["outcome_metrics"] == metrics
    assert "title" in case["translations"]["en"]


@pytest.mark.asyncio
async def test_contact_form_genuine_submission_persists_new_message(client: AsyncClient):
    """Proves that genuine contact form submission (without honeypot) creates a NEW message with 201."""
    payload = {
        "name": "Mariana Tech Lead",
        "email": "mariana@tech.com",
        "message": "Olá Eduardo, queremos conversar sobre uma colaboração em desenvolvimento web.",
    }
    resp = await client.post("/api/public/contact", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["ok"] is True
    assert "id" in data


@pytest.mark.asyncio
async def test_contact_form_honeypot_silently_returns_200_without_persisting(client: AsyncClient):
    """Proves that honeypot submission (website filled) returns 200 OK without persisting."""
    # 1. Admin login to record message count before
    admin_token = create_access_token({
        "sub": str(settings.ADMIN_GITHUB_ID),
        "id": str(settings.ADMIN_GITHUB_ID),
        "username": "fixture-owner",
        "role": "admin",
        "oauth_provider": "github",
        "oauth_user_id": str(settings.ADMIN_GITHUB_ID),
    })

    resp_list1 = await client.get("/api/admin/contact-messages", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp_list1.status_code == 200
    count_before = len(resp_list1.json())

    # 2. Spam payload with honeypot website filled
    spam_payload = {
        "name": "Crypto Spammer",
        "email": "spam@crypto.xyz",
        "message": "Earn 1000% returns guaranteed click here now!",
        "website": "http://spambot-link.ru",
    }
    resp_post = await client.post("/api/public/contact", json=spam_payload)
    assert resp_post.status_code == 200
    assert resp_post.json()["ok"] is True

    # 3. Message count must be unchanged (spam was NOT persisted)
    resp_list2 = await client.get("/api/admin/contact-messages", headers={"Authorization": f"Bearer {admin_token}"})
    assert resp_list2.status_code == 200
    count_after = len(resp_list2.json())
    assert count_after == count_before


@pytest.mark.asyncio
async def test_contact_form_rate_limiter_blocks_after_5_submissions(client: AsyncClient, monkeypatch):
    """
    Proves AR-020: POST /api/public/contact enforces a sliding window rate limit of 5 genuine
    messages per rolling hour keyed on the real TCP peer. Rotating/spoofing X-Forwarded-For does NOT
    bypass the 429 rate limit because untrusted proxies are not allowed to set client IP.
    """
    from app.api.public import reset_contact_rate_limiter, _contact_submission_timestamps
    reset_contact_rate_limiter()

    # Ensure TRUSTED_PROXY_IPS is empty (default)
    monkeypatch.setattr(settings, "TRUSTED_PROXY_IPS", [])

    # Submissions 1 through 5 from this peer must succeed with 201
    for i in range(1, 6):
        payload = {
            "name": f"Recrutador {i}",
            "email": f"recrutador{i}@enterprise.com",
            "message": f"Mensagem legítima de contato número {i} sobre oportunidade Staff.",
        }
        resp = await client.post("/api/public/contact", json=payload)
        assert resp.status_code == 201, f"Expected 201 on attempt {i}, got {resp.status_code}"

    # Submission 6 from the same peer must be rejected with 429 Too Many Requests
    payload_6 = {
        "name": "Recrutador 6",
        "email": "recrutador6@enterprise.com",
        "message": "Mensagem que deve ultrapassar o limite por IP permitido.",
    }
    resp_6 = await client.post("/api/public/contact", json=payload_6)
    assert resp_6.status_code == 429
    assert "excedido" in resp_6.json()["detail"].lower()

    # Anti-spoofing verification: Rotating/spoofing X-Forwarded-For does NOT bypass 429
    spoofed_headers_1 = {"X-Forwarded-For": "198.51.100.11"}
    resp_spoof_1 = await client.post("/api/public/contact", json=payload_6, headers=spoofed_headers_1)
    assert resp_spoof_1.status_code == 429, "Spoofed XFF must not bypass 429 when peer is untrusted"

    spoofed_headers_2 = {"X-Forwarded-For": "203.0.113.88, 10.0.0.1"}
    resp_spoof_2 = await client.post("/api/public/contact", json=payload_6, headers=spoofed_headers_2)
    assert resp_spoof_2.status_code == 429, "Spoofed XFF must not bypass 429 when peer is untrusted"

    # Verify that spoofed IPs did not create new entries in the in-memory map
    assert "198.51.100.11" not in _contact_submission_timestamps
    assert "203.0.113.88" not in _contact_submission_timestamps

    # Honeypot submission from the same peer still returns 200 silently
    honeypot_payload = {
        "name": "Spammer Bot",
        "email": "spammer@bot.com",
        "message": "Mensagem de spam com honeypot preenchido.",
        "website": "http://spam.xyz",
    }
    resp_hp = await client.post("/api/public/contact", json=honeypot_payload)
    assert resp_hp.status_code == 200

    # Trusted proxy support: when peer IP is in TRUSTED_PROXY_IPS, XFF first entry is honored
    reset_contact_rate_limiter()
    # In httpx ASGITransport, peer host is typically 'testclient' or '127.0.0.1'
    monkeypatch.setattr(settings, "TRUSTED_PROXY_IPS", ["testclient", "127.0.0.1"])
    trusted_proxy_headers = {"X-Forwarded-For": "203.0.113.99"}
    resp_proxy = await client.post("/api/public/contact", json=payload_6, headers=trusted_proxy_headers)
    assert resp_proxy.status_code == 201
    assert "203.0.113.99" in _contact_submission_timestamps

    reset_contact_rate_limiter()


@pytest.mark.asyncio
async def test_contact_messages_never_leak_on_public_surfaces(client: AsyncClient):
    """Proves that contact_messages are strictly private and never exposed on public GET endpoints."""
    # Public GET /api/public/contact must be 405 Method Not Allowed
    resp_get = await client.get("/api/public/contact")
    assert resp_get.status_code == 405

    # Check other public endpoints do not contain contact messages
    resp_set = await client.get("/api/public/site-settings")
    assert "contact_messages" not in resp_set.text
    assert "Crypto Spammer" not in resp_set.text


@pytest.mark.asyncio
async def test_admin_contact_messages_requires_admin_and_lifecycle(client: AsyncClient):
    """Proves admin contact lifecycle: list, patch status, delete, and non-admin 401/403 rejection."""
    # 1. Anonymous rejected
    resp_anon = await client.get("/api/admin/contact-messages")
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
    resp_guest = await client.get(
        "/api/admin/contact-messages",
        headers={"Authorization": f"Bearer {guest_token}"},
    )
    assert resp_guest.status_code == 403

    # 3. Create a genuine message
    post_resp = await client.post(
        "/api/public/contact",
        json={"name": "Recrutador Senior", "email": "rec@firm.com", "message": "Proposta para Head de Arquitetura."},
    )
    assert post_resp.status_code == 201
    msg_id = post_resp.json()["id"]

    # 4. Admin lists messages
    admin_token = create_access_token({
        "sub": str(settings.ADMIN_GITHUB_ID),
        "id": str(settings.ADMIN_GITHUB_ID),
        "username": "fixture-owner",
        "role": "admin",
        "oauth_provider": "github",
        "oauth_user_id": str(settings.ADMIN_GITHUB_ID),
    })
    resp_admin = await client.get(
        "/api/admin/contact-messages",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert resp_admin.status_code == 200
    msgs = resp_admin.json()
    target = next((m for m in msgs if m["id"] == msg_id), None)
    assert target is not None
    assert target["status"] == "NEW"

    # 5. Admin updates status to READ
    patch_resp = await client.patch(
        f"/api/admin/contact-messages/{msg_id}",
        json={"status": "READ"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "READ"

    # 6. Admin deletes message
    del_resp = await client.delete(
        f"/api/admin/contact-messages/{msg_id}",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert del_resp.status_code == 200
    assert del_resp.json()["ok"] is True


@pytest.mark.asyncio
async def test_security_headers_present_on_all_responses(client: AsyncClient):
    """Proves that security headers (nosniff, DENY, strict-origin, CSP, Permissions-Policy) are present on responses."""
    resp = await client.get("/health")
    assert resp.status_code == 200

    headers = resp.headers
    assert headers.get("X-Content-Type-Options") == "nosniff"
    assert headers.get("X-Frame-Options") == "DENY"
    assert headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "geolocation=()" in headers.get("Permissions-Policy", "")
    csp = headers.get("Content-Security-Policy", "")
    assert "default-src 'self'" in csp
    assert "https://cdn.jsdelivr.net" in csp


@pytest.mark.asyncio
async def test_security_headers_hsts_in_production(client: AsyncClient, monkeypatch):
    """Proves that Strict-Transport-Security header is attached when ENVIRONMENT == 'production'."""
    monkeypatch.setattr(settings, "ENVIRONMENT", "production")
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert "max-age=63072000" in resp.headers.get("Strict-Transport-Security", "")


def test_cv_export_preserves_the_public_pdf(tmp_path):
    result = generate_all_cvs(output_dir=tmp_path)
    exported = Path(result["pt"])

    assert result["pt"] == result["en"]
    assert exported.parent == tmp_path
    assert exported.name == PUBLIC_CV.name
    content = exported.read_bytes()
    assert content.startswith(b"%PDF")
    assert content == PUBLIC_CV.read_bytes()
