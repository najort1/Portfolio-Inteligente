import logging
from typing import Any, Dict, List, Optional
import httpx

from app.config import settings

logger = logging.getLogger(__name__)

GITHUB_API_BASE_URL = "https://api.github.com"


def is_valid_github_token(token: Optional[str]) -> bool:
    if not token:
        return False
    t = token.strip()
    if not t or t.lower().startswith("your_") or t.lower() in ("none", "null", "undefined"):
        return False
    return True


class GitHubClient:
    """
    Client for interacting with the GitHub REST API.
    Supports real HTTP requests with optional personal access token
    and includes deterministic mock fallbacks for offline testing and development.
    """

    def __init__(self, token: Optional[str] = None):
        raw_token = token if token is not None else settings.GITHUB_TOKEN
        self.token = raw_token.strip() if is_valid_github_token(raw_token) else None
        self.headers = {
            "Accept": "application/vnd.github.v3+json",
            "User-Agent": "Portfolio-AI-Curator/1.0",
        }
        if self.token:
            self.headers["Authorization"] = f"Bearer {self.token}"

    async def list_user_repositories(self, username: str) -> List[Dict[str, Any]]:
        """
        Lists public repositories for a given GitHub username.
        Uses deterministic mock repos ONLY in test environment or when explicitly configured for dev auth with demo user.
        Fails closed with RuntimeError on real GitHub API errors.
        """
        if settings.ENVIRONMENT == "test" or (
            settings.ALLOW_DEV_AUTH and not self.token and username in ("octocat", "test_user", "test")
        ):
            return self._get_deterministic_mock_repos(username)

        url = f"{GITHUB_API_BASE_URL}/users/{username}/repos?per_page=100&type=owner&sort=pushed"

        try:
            async with httpx.AsyncClient(timeout=10.0, headers=self.headers) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    return resp.json()
                error_msg = f"GitHub API error fetching repos for '{username}': HTTP {resp.status_code} - {resp.text}"
                logger.error(error_msg)
                raise RuntimeError(error_msg)
        except httpx.RequestError as exc:
            error_msg = f"Network failure communicating with GitHub API for user '{username}': {exc}"
            logger.error(error_msg)
            raise RuntimeError(error_msg) from exc

    async def resolve_latest_commit_sha(
        self, owner: str, repo_name: str, default_branch: str = "main"
    ) -> Optional[str]:
        """
        Fetches the latest commit SHA for a repository on the default branch.
        Uses deterministic mock SHA in test/mock mode.
        """
        if settings.ENVIRONMENT == "test" or (
            settings.ALLOW_DEV_AUTH and not self.token and owner in ("octocat", "test_user", "test")
        ):
            for r in self._get_deterministic_mock_repos(owner):
                if r["name"].lower() == repo_name.lower():
                    return r.get("last_commit_sha")
            return None

        url = f"{GITHUB_API_BASE_URL}/repos/{owner}/{repo_name}/commits?sha={default_branch}&per_page=1"
        try:
            async with httpx.AsyncClient(timeout=10.0, headers=self.headers) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    commits = resp.json()
                    if isinstance(commits, list) and len(commits) > 0:
                        return commits[0].get("sha")
                logger.warning(
                    "Could not resolve commit SHA for %s/%s: HTTP %d",
                    owner,
                    repo_name,
                    resp.status_code,
                )
        except Exception as exc:
            logger.warning("Error resolving commit SHA for %s/%s: %s", owner, repo_name, exc)
        return None

    async def get_repository_details(self, owner: str, repo: str) -> Dict[str, Any]:
        """Fetches repository metadata and latest commit SHA."""
        if settings.ENVIRONMENT == "test" or (
            settings.ALLOW_DEV_AUTH and not self.token and owner in ("octocat", "test_user", "test")
        ):
            for r in self._get_deterministic_mock_repos(owner):
                if r["name"].lower() == repo.lower():
                    return r
            return {
                "id": 99999,
                "name": repo,
                "full_name": f"{owner}/{repo}",
                "html_url": f"https://github.com/{owner}/{repo}",
                "description": f"Repository {repo}",
                "fork": False,
                "archived": False,
                "stargazers_count": 10,
                "forks_count": 2,
                "language": "Python",
                "last_commit_sha": "fallback_sha_1234567890",
                "default_branch": "main",
            }

        url = f"{GITHUB_API_BASE_URL}/repos/{owner}/{repo}"
        try:
            async with httpx.AsyncClient(timeout=10.0, headers=self.headers) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    repo_data = resp.json()
                    # Fetch latest commit
                    commits_url = f"{GITHUB_API_BASE_URL}/repos/{owner}/{repo}/commits?per_page=1"
                    c_resp = await client.get(commits_url)
                    if c_resp.status_code == 200 and len(c_resp.json()) > 0:
                        repo_data["last_commit_sha"] = c_resp.json()[0]["sha"]
                    return repo_data
                error_msg = f"GitHub API error fetching repo {owner}/{repo}: HTTP {resp.status_code}"
                logger.error(error_msg)
                raise RuntimeError(error_msg)
        except httpx.RequestError as exc:
            error_msg = f"Network failure fetching repo {owner}/{repo}: {exc}"
            logger.error(error_msg)
            raise RuntimeError(error_msg) from exc

    async def get_repository_tree(
        self, owner: str, repo: str, branch: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        Fetches the recursive Git tree for a repository.
        Attempts branch fallback: branch -> 'main' -> 'master' -> 'HEAD'.
        In test or mock mode, returns a deterministic mock tree without network calls.
        """
        if settings.ENVIRONMENT == "test" or (
            settings.ALLOW_DEV_AUTH and not self.token and owner in ("octocat", "test_user", "test")
        ):
            return self._get_deterministic_mock_tree(repo)

        candidate_branches: List[str] = []
        if branch:
            candidate_branches.append(branch)
        for b in ("main", "master", "HEAD"):
            if b not in candidate_branches:
                candidate_branches.append(b)

        for candidate in candidate_branches:
            url = f"{GITHUB_API_BASE_URL}/repos/{owner}/{repo}/git/trees/{candidate}?recursive=1"
            try:
                async with httpx.AsyncClient(timeout=10.0, headers=self.headers) as client:
                    resp = await client.get(url)
                    if resp.status_code == 200:
                        data = resp.json()
                        tree = data.get("tree", [])
                        if isinstance(tree, list):
                            return tree
                    elif resp.status_code in (403, 429):
                        logger.warning(
                            "GitHub API rate limit or access denied for %s/%s (branch %s): HTTP %d. Aborting candidate branch probing.",
                            owner,
                            repo,
                            candidate,
                            resp.status_code,
                        )
                        break
                    elif resp.status_code == 404:
                        logger.info(
                            "Branch '%s' not found for %s/%s tree, falling back...",
                            candidate,
                            owner,
                            repo,
                        )
                        continue
                    else:
                        logger.warning(
                            "GitHub API error fetching tree for %s/%s (branch %s): HTTP %d",
                            owner,
                            repo,
                            candidate,
                            resp.status_code,
                        )
            except Exception as exc:
                logger.warning(
                    "Network error fetching tree for %s/%s (branch %s): %s",
                    owner,
                    repo,
                    candidate,
                    exc,
                )

        return []

    async def get_repository_file_content(
        self, owner: str, repo: str, file_path: str, ref: str = "main"
    ) -> Optional[str]:
        """
        Fetches raw content of a specific file.
        In test or mock mode, uses deterministic mock content when available.
        Clean headers without Authorization or Accept: vnd.github are strictly used
        for raw.githubusercontent.com to avoid CDN 404 rejections on public repos.
        """
        if settings.ENVIRONMENT == "test" or (
            settings.ALLOW_DEV_AUTH and not self.token and owner in ("octocat", "test_user", "test")
        ):
            return self._get_deterministic_mock_file_content(repo, file_path)

        url = f"https://raw.githubusercontent.com/{owner}/{repo}/{ref}/{file_path}"
        raw_headers = {
            "User-Agent": "Portfolio-AI-Curator/1.0",
        }
        try:
            async with httpx.AsyncClient(timeout=10.0, headers=raw_headers) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    return resp.text
        except Exception:
            pass
        return None

    def _get_deterministic_mock_file_content(self, repo: str, file_path: str) -> Optional[str]:
        """Provides deterministic file contents for mock repositories in test environment."""
        name_lower = repo.lower()
        if "aurora" in name_lower or "event" in name_lower:
            if file_path in ("README.md", "readme.md"):
                return (
                    "# aurora-event-engine\n\n"
                    "High-throughput asynchronous event processing and transactional outbox engine.\n"
                    "Primary Language: Python\n"
                )
            elif file_path == "pyproject.toml":
                return (
                    '[project]\nname = "aurora-event-engine"\nversion = "0.1.0"\n'
                    'dependencies = ["fastapi>=0.110.0", "pydantic>=2.0"]\n'
                )
            elif file_path == "docker-compose.yml":
                return "version: '3.8'\nservices:\n  engine:\n    build: .\n    ports:\n      - '8000:8000'\n"
            elif file_path == "app/main.py":
                return (
                    "from fastapi import FastAPI\n\n"
                    "app = FastAPI(title='Aurora Event Engine')\n\n"
                    "@app.get('/health')\n"
                    "def health_check():\n"
                    "    return {'status': 'healthy'}\n"
                )
            elif file_path == "app/services/event_engine.py":
                return (
                    "class EventEngine:\n"
                    "    def __init__(self):\n"
                    "        self.active = True\n\n"
                    "    async def process_batch(self, events: list):\n"
                    "        return [e for e in events if e.get('valid')]\n"
                )
            elif file_path == "app/models/event.py":
                return (
                    "from pydantic import BaseModel\n\n"
                    "class EventPayload(BaseModel):\n"
                    "    event_id: str\n"
                    "    data: dict\n"
                )
            elif file_path == "tests/test_event_engine.py":
                return (
                    "import pytest\n\n"
                    "def test_event_engine_processing():\n"
                    "    assert True\n"
                )
        return None

    def _get_deterministic_mock_tree(self, repo_name: str) -> List[Dict[str, Any]]:
        """Provides a deterministic recursive Git tree for testing and offline development."""
        name_lower = repo_name.lower()
        if "aurora" in name_lower or "event" in name_lower:
            return [
                {"path": "README.md", "type": "blob", "size": 1250},
                {"path": "pyproject.toml", "type": "blob", "size": 650},
                {"path": "docker-compose.yml", "type": "blob", "size": 450},
                {"path": "Dockerfile", "type": "blob", "size": 320},
                {"path": "app/main.py", "type": "blob", "size": 1800},
                {"path": "app/services/event_engine.py", "type": "blob", "size": 3200},
                {"path": "app/models/event.py", "type": "blob", "size": 1900},
                {"path": "tests/test_event_engine.py", "type": "blob", "size": 2100},
            ]
        elif "sentinel" in name_lower or "mesh" in name_lower:
            return [
                {"path": "README.md", "type": "blob", "size": 1100},
                {"path": "package.json", "type": "blob", "size": 520},
                {"path": "src/index.ts", "type": "blob", "size": 1400},
                {"path": "src/services/auth_mesh.ts", "type": "blob", "size": 2800},
                {"path": "tests/auth_mesh.test.ts", "type": "blob", "size": 1700},
            ]
        elif "pulse" in name_lower or "stream" in name_lower:
            return [
                {"path": "README.md", "type": "blob", "size": 980},
                {"path": "go.mod", "type": "blob", "size": 350},
                {"path": "main.go", "type": "blob", "size": 1500},
                {"path": "pipeline/stream.go", "type": "blob", "size": 2900},
                {"path": "pipeline/stream_test.go", "type": "blob", "size": 1600},
            ]
        elif "todo" in name_lower:
            return [
                {"path": "README.md", "type": "blob", "size": 400},
                {"path": "package.json", "type": "blob", "size": 380},
                {"path": "src/App.jsx", "type": "blob", "size": 850},
                {"path": "src/index.js", "type": "blob", "size": 420},
            ]
        return [
            {"path": "README.md", "type": "blob", "size": 600},
            {"path": "pyproject.toml", "type": "blob", "size": 400},
            {"path": "main.py", "type": "blob", "size": 900},
            {"path": "services/core_service.py", "type": "blob", "size": 1500},
            {"path": "tests/test_core.py", "type": "blob", "size": 800},
        ]

    def _get_deterministic_mock_repos(self, username: str) -> List[Dict[str, Any]]:
        """Provides a deterministic set of realistic and tutorial repositories for testing."""
        return [
            {
                "id": 10101,
                "name": "aurora-event-engine",
                "full_name": f"{username}/aurora-event-engine",
                "html_url": f"https://github.com/{username}/aurora-event-engine",
                "description": "High-throughput asynchronous event processing and transactional outbox engine.",
                "fork": False,
                "archived": False,
                "stargazers_count": 342,
                "forks_count": 48,
                "language": "Python",
                "last_commit_sha": "a7c8f9b2d4e13876acbd102394857612efc4a9b1",
                "default_branch": "main",
            },
            {
                "id": 10102,
                "name": "sentinel-guard-mesh",
                "full_name": f"{username}/sentinel-guard-mesh",
                "html_url": f"https://github.com/{username}/sentinel-guard-mesh",
                "description": "Distributed authorization mesh with OPA compiled to WebAssembly.",
                "fork": False,
                "archived": False,
                "stargazers_count": 189,
                "forks_count": 27,
                "language": "TypeScript",
                "last_commit_sha": "f1a2b3c4d5e6789012345678abcdef0123456789",
                "default_branch": "main",
            },
            {
                "id": 10103,
                "name": "pulse-metric-stream",
                "full_name": f"{username}/pulse-metric-stream",
                "html_url": f"https://github.com/{username}/pulse-metric-stream",
                "description": "IoT telemetry stream pipeline in Go with lock-free ring buffers.",
                "fork": False,
                "archived": False,
                "stargazers_count": 95,
                "forks_count": 14,
                "language": "Go",
                "last_commit_sha": "9876543210fedcba9876543210abcdef01234567",
                "default_branch": "main",
            },
            {
                "id": 20101,
                "name": "super-todo-app-react",
                "full_name": f"{username}/super-todo-app-react",
                "html_url": f"https://github.com/{username}/super-todo-app-react",
                "description": "Simple Todo App with local storage and useState.",
                "fork": False,
                "archived": False,
                "stargazers_count": 2,
                "forks_count": 0,
                "language": "JavaScript",
                "last_commit_sha": "3333aaaa4444bbbb5555cccc6666dddd7777eeee",
                "default_branch": "main",
            },
            {
                "id": 30101,
                "name": "forked-tutorial-repo",
                "full_name": f"{username}/forked-tutorial-repo",
                "html_url": f"https://github.com/{username}/forked-tutorial-repo",
                "description": "Forked repository that should be skipped by curator pre-filtering.",
                "fork": True,
                "archived": False,
                "stargazers_count": 5,
                "forks_count": 1,
                "language": "Python",
                "last_commit_sha": "forked_sha_123",
                "default_branch": "main",
            },
            {
                "id": 30102,
                "name": "old-archived-repo",
                "full_name": f"{username}/old-archived-repo",
                "html_url": f"https://github.com/{username}/old-archived-repo",
                "description": "Archived repository that should be skipped by curator pre-filtering.",
                "fork": False,
                "archived": True,
                "stargazers_count": 12,
                "forks_count": 2,
                "language": "Python",
                "last_commit_sha": "archived_sha_456",
                "default_branch": "main",
            },
        ]
