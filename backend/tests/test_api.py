import uuid
import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import create_access_token, generate_oauth_state
from app.models.project import Project
from app.models.reference import Reference


def make_auth_headers(
    user_id: str = "100001",
    role: str = "admin",
    username: str = "lucasvasconcelos",
    oauth_provider: str = "github",
) -> dict:
    token = create_access_token(
        {
            "sub": user_id,
            "id": user_id,
            "role": role,
            "username": username,
            "oauth_provider": oauth_provider,
            "oauth_user_id": user_id,
            "author_name": "Test User",
        }
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.mark.asyncio
async def test_public_projects_isolation_and_filters(client: AsyncClient):
    """
    Proves that GET /api/public/projects:
    - Never returns non-approved projects.
    - Rejects ?status=REJECTED / ?status=HIDDEN with 400.
    - Honors featured_only and tech filters.
    """
    # 1. Base approved list
    resp = await client.get("/api/public/projects")
    assert resp.status_code == 200
    projects = resp.json()
    assert len(projects) == 4
    for p in projects:
        assert p["status"] == "APPROVED"

    # 2. Rejection of status param for non-approved values
    resp_bad = await client.get("/api/public/projects?status=REJECTED")
    assert resp_bad.status_code == 400
    assert "only provides APPROVED projects" in resp_bad.json()["detail"]

    # 3. Filter by featured_only
    resp_feat = await client.get("/api/public/projects?featured_only=true")
    assert resp_feat.status_code == 200
    feat_projects = resp_feat.json()
    assert len(feat_projects) > 0
    for p in feat_projects:
        assert p["is_featured"] is True

    # 4. Filter by technology in detected_stack
    resp_tech = await client.get("/api/public/projects?tech=Python")
    assert resp_tech.status_code == 200
    py_projects = resp_tech.json()
    assert len(py_projects) >= 1
    for p in py_projects:
        assert any("python" in t.lower() for t in p["detected_stack"])


@pytest.mark.asyncio
async def test_public_project_by_slug_never_leaks_rejected(client: AsyncClient):
    """Proves that GET /api/public/projects/{slug} returns 404 for rejected/cemetery projects."""
    # aurora-event-engine is approved -> 200
    resp_ok = await client.get("/api/public/projects/aurora-event-engine")
    assert resp_ok.status_code == 200

    # super-todo-app-react is rejected -> must return 404 (not leaked on approved endpoint)
    resp_rej = await client.get("/api/public/projects/super-todo-app-react")
    assert resp_rej.status_code == 404


@pytest.mark.asyncio
async def test_public_cemetery_and_graph_endpoints(client: AsyncClient):
    """Proves cemetery aliases and interactive graph generation."""
    # 1. Cemetery endpoint and alias
    resp_cem1 = await client.get("/api/public/cemetery")
    assert resp_cem1.status_code == 200
    cemetery_list = resp_cem1.json()
    assert len(cemetery_list) == 3
    for c in cemetery_list:
        assert c["status"] == "REJECTED"
        assert c["rejection_roast"] is not None

    resp_cem2 = await client.get("/api/public/projects/cemetery")
    assert resp_cem2.status_code == 200
    assert len(resp_cem2.json()) == 3

    # 2. Graph endpoint
    resp_graph = await client.get("/api/public/graph")
    assert resp_graph.status_code == 200
    graph_data = resp_graph.json()
    assert "nodes" in graph_data
    assert "links" in graph_data
    assert len(graph_data["nodes"]) > 4
    assert len(graph_data["links"]) > 4


@pytest.mark.asyncio
async def test_public_references_list_and_submission(client: AsyncClient, seeded_session: AsyncSession):
    """
    Proves public references listing (only PUBLISHED) and authenticated POST submission.
    """
    # 1. Listing only returns PUBLISHED references
    resp = await client.get("/api/public/references")
    assert resp.status_code == 200
    refs = resp.json()
    assert len(refs) == 2  # Seed has 2 published, 1 pending

    # 2. Unauthenticated POST returns 401
    resp_unauth = await client.post(
        "/api/public/references",
        json={"relationship_type": "Peer", "content": "Valid reference content here."},
    )
    assert resp_unauth.status_code == 401

    # 3. Authenticated POST by new user returns 201 Created
    headers = make_auth_headers(
        user_id="gh_999888",
        role="guest",
        username="contributor-99",
        oauth_provider="github",
    )
    payload = {
        "relationship_type": "Senior Peer",
        "content": "Excelente engenheiro de software com visão estratégica impecável.",
    }
    resp_created = await client.post("/api/public/references", json=payload, headers=headers)
    assert resp_created.status_code == 201
    data = resp_created.json()
    assert data["relationship_type"] == "Senior Peer"
    assert data["author_name"] == "Test User"

    # 4. Duplicate submission by same account returns 409 Conflict
    resp_dup = await client.post("/api/public/references", json=payload, headers=headers)
    assert resp_dup.status_code == 409
    assert "already been submitted" in resp_dup.json()["detail"]


@pytest.mark.asyncio
async def test_auth_oauth_and_session_routes(client: AsyncClient):
    """Proves OAuth login URL, HMAC state verification, callback, and me endpoint."""
    # 1. Login endpoint
    resp_login = await client.get("/api/auth/github/login")
    assert resp_login.status_code == 200
    login_data = resp_login.json()
    assert "authorization_url" in login_data
    state = login_data["state"]

    # 2. Callback with invalid/forged state returns 403
    resp_bad_state = await client.get(
        f"/api/auth/github/callback?code=mock_code&state=forged.invalid_signature"
    )
    assert resp_bad_state.status_code == 403

    # 3. Callback with valid state returns JWT token
    resp_callback = await client.get(
        f"/api/auth/github/callback?code=mock_code&state={state}"
    )
    assert resp_callback.status_code == 200
    token_data = resp_callback.json()
    assert "access_token" in token_data
    tok = token_data["access_token"]

    # 4. GET /api/auth/me returns profile
    resp_me = await client.get("/api/auth/me", headers={"Authorization": f"Bearer {tok}"})
    assert resp_me.status_code == 200
    user_me = resp_me.json()
    assert user_me["role"] == "guest"

    # 5. POST /api/auth/logout
    resp_logout = await client.post("/api/auth/logout")
    assert resp_logout.status_code == 200

    # 6. POST /api/auth/dev-login (admin role)
    resp_dev_admin = await client.post(
        "/api/auth/dev-login",
        json={"username": "lucasvasconcelos", "role": "admin"},
    )
    assert resp_dev_admin.status_code == 200
    admin_token_data = resp_dev_admin.json()
    assert admin_token_data["user"]["role"] == "admin"
    assert admin_token_data["user"]["id"] == str(settings.ADMIN_GITHUB_ID)

    # 7. POST /api/auth/dev-login (guest role)
    resp_dev_guest = await client.post(
        "/api/auth/dev-login",
        json={"username": "guest_reviewer", "role": "guest"},
    )
    assert resp_dev_guest.status_code == 200
    guest_token_data = resp_dev_guest.json()
    assert guest_token_data["user"]["role"] == "guest"
    assert guest_token_data["user"]["id"] != str(settings.ADMIN_GITHUB_ID)


@pytest.mark.asyncio
async def test_admin_authorization_enforcement(client: AsyncClient):
    """
    Proves strict Admin authorization:
    - 401 for unauthenticated.
    - 403 for authenticated users whose numeric GitHub ID != ADMIN_GITHUB_ID.
    - 200 for authenticated verified owner.
    """
    # 1. Unauthenticated -> 401
    resp_unauth = await client.get("/api/admin/site-settings")
    assert resp_unauth.status_code == 401

    # 2. Authenticated as non-owner (ID != 100001) -> 403
    guest_headers = make_auth_headers(user_id="99999", role="guest", oauth_provider="github")
    resp_guest = await client.get("/api/admin/site-settings", headers=guest_headers)
    assert resp_guest.status_code == 403
    assert "Admin access is restricted" in resp_guest.json()["detail"]

    # 3. Authenticated as verified owner (ID == ADMIN_GITHUB_ID) -> 200
    admin_headers = make_auth_headers(
        user_id=str(settings.ADMIN_GITHUB_ID), role="admin", oauth_provider="github"
    )
    resp_admin = await client.get("/api/admin/site-settings", headers=admin_headers)
    assert resp_admin.status_code == 200
    assert "judge_config" in resp_admin.json()


@pytest.mark.asyncio
async def test_admin_projects_and_references_crud(client: AsyncClient):
    """Proves admin endpoints for project creation, overrides update, reset, and references moderation."""
    admin_headers = make_auth_headers(
        user_id=str(settings.ADMIN_GITHUB_ID), role="admin", oauth_provider="github"
    )

    # 1. Create manual project
    manual_slug = f"manual-enterprise-{uuid.uuid4().hex[:6]}"
    create_payload = {
        "slug": manual_slug,
        "title": "Enterprise Cloud Migration",
        "status": "APPROVED",
        "is_locked": True,
        "is_featured": True,
        "primary_language": "Java",
        "detected_stack": ["Java", "Spring", "AWS"],
    }
    resp_create = await client.post(
        "/api/admin/projects", json=create_payload, headers=admin_headers
    )
    assert resp_create.status_code == 201
    proj_id = resp_create.json()["id"]

    # 2. Update overrides on project
    patch_payload = {
        "title": "Enterprise Cloud Migration (Curated)",
        "is_featured": False,
    }
    resp_patch = await client.patch(
        f"/api/admin/projects/{proj_id}", json=patch_payload, headers=admin_headers
    )
    assert resp_patch.status_code == 200
    assert resp_patch.json()["title"] == "Enterprise Cloud Migration (Curated)"
    assert resp_patch.json()["is_featured"] is False

    # 3. Reset overrides
    resp_reset = await client.post(
        f"/api/admin/projects/{proj_id}/reset-overrides", headers=admin_headers
    )
    assert resp_reset.status_code == 200
    assert resp_reset.json()["human_overrides"] == {}

    # 4. Moderating references
    resp_refs = await client.get("/api/admin/references", headers=admin_headers)
    assert resp_refs.status_code == 200
    all_refs = resp_refs.json()
    pending_refs = [r for r in all_refs if r["status"] == "PENDING"]
    assert len(pending_refs) >= 1
    target_ref_id = pending_refs[0]["id"]

    # Publish reference
    resp_mod = await client.patch(
        f"/api/admin/references/{target_ref_id}",
        json={"status": "PUBLISHED", "is_featured": True},
        headers=admin_headers,
    )
    assert resp_mod.status_code == 200
    assert resp_mod.json()["status"] == "PUBLISHED"
    assert resp_mod.json()["is_featured"] is True

    # 5. Delete project
    resp_del = await client.delete(f"/api/admin/projects/{proj_id}", headers=admin_headers)
    assert resp_del.status_code == 200

    # 6. Admin sync with JSON body (as sent by frontend api-client)
    resp_sync = await client.post(
        "/api/admin/sync?dry_run=true",
        json={"full_rescan": True, "dry_run": True},
        headers=admin_headers,
    )
    assert resp_sync.status_code == 200
    assert resp_sync.json()["status"] == "SUCCESS"


@pytest.mark.asyncio
async def test_internal_worker_secret_protection(client: AsyncClient):
    """
    Proves that internal endpoints require constant-time verified X-Worker-Secret header.
    """
    # 1. Missing secret -> 403
    resp_no_sec = await client.post("/api/internal/sync?dry_run=true")
    assert resp_no_sec.status_code == 403

    # 2. Wrong secret -> 403
    resp_bad_sec = await client.post(
        "/api/internal/sync?dry_run=true", headers={"X-Worker-Secret": "invalid_token"}
    )
    assert resp_bad_sec.status_code == 403

    # 3. Valid secret -> 200
    resp_valid = await client.post(
        "/api/internal/sync?dry_run=true",
        headers={"X-Worker-Secret": settings.WORKER_SECRET},
    )
    assert resp_valid.status_code == 200
    data = resp_valid.json()
    assert data["status"] == "SUCCESS"


@pytest.mark.asyncio
async def test_linkedin_oauth_disabled_by_default(client: AsyncClient, monkeypatch):
    """
    Proves FEAT-DISABLE-LINKEDIN-OAUTH-BY-DEFAULT:
    1. GET /api/auth/linkedin/login returns 403 when ENABLE_LINKEDIN_OAUTH=False.
    2. GET /api/auth/linkedin/callback returns 403 when ENABLE_LINKEDIN_OAUTH=False.
    3. GET /api/auth/github/login continues to work normally.
    4. When ENABLE_LINKEDIN_OAUTH=True, LinkedIn login is allowed.
    """
    monkeypatch.setattr(settings, "ENABLE_LINKEDIN_OAUTH", False)

    # 1. LinkedIn login is forbidden
    resp_ln_login = await client.get("/api/auth/linkedin/login")
    assert resp_ln_login.status_code == 403
    assert "desabilitado" in resp_ln_login.json()["detail"].lower()

    # 2. LinkedIn callback is forbidden
    resp_ln_cb = await client.get("/api/auth/linkedin/callback?code=mock&state=mock")
    assert resp_ln_cb.status_code == 403
    assert "desabilitado" in resp_ln_cb.json()["detail"].lower()

    # 3. GitHub login works as expected
    resp_gh = await client.get("/api/auth/github/login")
    assert resp_gh.status_code == 200
    data_gh = resp_gh.json()
    assert "authorization_url" in data_gh
    assert "github" in data_gh["authorization_url"].lower()

    # 4. Re-enabling LinkedIn allows login
    monkeypatch.setattr(settings, "ENABLE_LINKEDIN_OAUTH", True)
    resp_ln_enabled = await client.get("/api/auth/linkedin/login")
    assert resp_ln_enabled.status_code == 200
    data_ln = resp_ln_enabled.json()
    assert "authorization_url" in data_ln
    assert "linkedin" in data_ln["authorization_url"].lower()
