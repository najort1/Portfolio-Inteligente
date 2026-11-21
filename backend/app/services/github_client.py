import logging
from typing import Any, Dict, List, Optional
import httpx

from app.config import settings

logger = logging.getLogger(__name__)

GITHUB_API_BASE_URL = "https://api.github.com"


class GitHubClient:
    """
    Client for interacting with the GitHub REST API.
    Supports real HTTP requests with optional personal access token
    and includes deterministic mock fallbacks for offline testing and development.
    """

    def __init__(self, token: Optional[str] = None):
        self.token = token or settings.GITHUB_TOKEN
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

    async def get_repository_file_content(
        self, owner: str, repo: str, file_path: str, ref: str = "main"
    ) -> Optional[str]:
        """
        Fetches raw content of a specific file.
        In test or mock mode, avoids live HTTP calls to raw.githubusercontent.com and returns None.
        """
        if settings.ENVIRONMENT == "test" or (
            settings.ALLOW_DEV_AUTH and not self.token and owner in ("octocat", "test_user", "test")
        ):
            return None

        url = f"https://raw.githubusercontent.com/{owner}/{repo}/{ref}/{file_path}"
        try:
            async with httpx.AsyncClient(timeout=10.0, headers=self.headers) as client:
                resp = await client.get(url)
                if resp.status_code == 200:
                    return resp.text
        except Exception:
            pass
        return None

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
