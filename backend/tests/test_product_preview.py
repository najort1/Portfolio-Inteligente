import pytest

from app.schemas.judge import JudgeEvaluationSchema
from app.services.curator import grounded_product_preview, run_curation_sync
from app.services.github_client import GitHubClient


@pytest.fixture
def preview_payload():
    return {
        "kind": "workflow",
        "title": {"pt": "Curadoria de projetos", "en": "Project curation"},
        "items": [
            {
                "label": {"pt": "Entrada", "en": "Input"},
                "value": {"pt": "Repositórios do GitHub", "en": "GitHub repositories"},
            },
            {
                "label": {"pt": "Resultado", "en": "Result"},
                "value": {"pt": "Projetos avaliados", "en": "Evaluated projects"},
            },
        ],
        "source_path": "README.md",
        "source_excerpt": "Reads GitHub repositories and returns evaluated projects.",
    }


def evaluate(preview):
    return JudgeEvaluationSchema.model_validate(
        {
            "score": 8.5,
            "approved": True,
            "status": "APPROVED",
            "technical_justification": "Repo with separable responsibilities.",
            "detected_stack": ["Python"],
            "business_copy": {
                "pitch": "Project curation",
                "target_audience": "Portfolio owners",
                "business_value": "Collected and scored projects",
                "problem_solved": "Manual curation",
            },
            "technical_copy": {
                "architecture_summary": "Reads and evaluates repositories",
                "key_patterns": "Separate adapters",
                "tech_highlights": "Repository processing",
                "trade_offs": "External service dependency",
            },
            "product_preview": preview,
        }
    )


@pytest.mark.parametrize(
    "invalid_field",
    [
        {"kind": "html"},
        {"title": {"pt": "<div>HTML</div>", "en": "Title"}},
        {"title": {"pt": "x" * 53, "en": "Title"}},
        {"items": []},
        {"source_path": "../README.md"},
        {"source_excerpt": ""},
    ],
)
def test_optional_preview_can_fail_without_changing_verdict(preview_payload, invalid_field):
    evaluation = evaluate({**preview_payload, **invalid_field})
    assert evaluation.product_preview is None
    assert evaluation.status == "APPROVED"
    assert evaluation.score == 8.5


def test_preview_requires_sampled_source_content(preview_payload):
    preview = evaluate(preview_payload).product_preview
    assert grounded_product_preview(
        preview, {"readme_excerpt": "Fallback repository metadata", "directory_tree": ["README.md"]}
    ) is None
    assert grounded_product_preview(preview, {"readme_path": "README.md", "readme_excerpt": " "}) is None
    assert grounded_product_preview(
        preview, {"readme_path": "README.md", "readme_excerpt": "Source content changed."}
    ) is None
    assert grounded_product_preview(
        preview, {"manifests": {"README.md": preview_payload["source_excerpt"]}}
    ) is None
    assert grounded_product_preview(
        preview,
        {"code_samples": {"README.md": "Reads GitHub\n repositories and returns evaluated projects.\n"}},
    ) == {key: value for key, value in preview_payload.items() if key != "source_excerpt"}


@pytest.mark.asyncio
async def test_sync_exposes_grounded_preview_and_keeps_it_on_unusable_update(
    client, seeded_session, monkeypatch, preview_payload
):
    async def revalidate(slugs):
        return True

    monkeypatch.setattr("app.services.curator.trigger_frontend_revalidation", revalidate)
    slug = "preview-probe"
    expected = {key: value for key, value in preview_payload.items() if key != "source_excerpt"}

    class Repository(GitHubClient):
        commit_sha = "preview-fixture"

        async def list_user_repositories(self, username):
            return [
                {
                    "id": 89123,
                    "name": slug,
                    "full_name": f"{username}/{slug}",
                    "last_commit_sha": self.commit_sha,
                    "language": "Python",
                }
            ]

        async def get_repository_tree(self, owner, repo, branch):
            return [{"path": "README.md", "type": "blob", "size": 90}]

        async def get_repository_file_content(self, owner, repo, path, ref):
            if path == "README.md":
                return "Reads GitHub repositories and returns evaluated projects."
            return None

    class Judge:
        preview = preview_payload

        async def evaluate_repository(self, context, settings):
            return evaluate(self.preview)

    judge = Judge()
    repository = Repository()
    run = await run_curation_sync(seeded_session, judge_provider=judge, github_client=repository)
    assert run.status == "SUCCESS"
    detail = await client.get(f"/api/public/projects/{slug}")
    assert detail.status_code == 200
    assert detail.json()["product_preview"] == expected

    judge.preview = {**preview_payload, "source_path": "docs/missing.md"}
    run = await run_curation_sync(seeded_session, force=True, judge_provider=judge, github_client=repository)
    assert run.status == "SUCCESS"
    public = await client.get("/api/public/projects")
    found = next(project for project in public.json() if project["slug"] == slug)
    assert found["product_preview"] == expected

    repository.commit_sha = "updated-preview-fixture"
    run = await run_curation_sync(seeded_session, force=True, dry_run=True, judge_provider=judge, github_client=repository)
    assert run.status == "SUCCESS"
    detail = await client.get(f"/api/public/projects/{slug}")
    assert detail.json()["product_preview"] == expected

    run = await run_curation_sync(seeded_session, judge_provider=judge, github_client=repository)
    assert run.status == "SUCCESS"
    detail = await client.get(f"/api/public/projects/{slug}")
    assert detail.json()["product_preview"] is None
