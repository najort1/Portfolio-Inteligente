import logging
from typing import Any, Dict, List, Optional
from app.services.github_client import GitHubClient

logger = logging.getLogger(__name__)

COMMON_MANIFESTS = [
    "pyproject.toml",
    "requirements.txt",
    "package.json",
    "go.mod",
    "Cargo.toml",
    "pom.xml",
    "build.gradle",
]

COMMON_KEY_FILES = [
    "docker-compose.yml",
    "Dockerfile",
    "architecture.md",
    "ARCHITECTURE.md",
]


class ContextExtractor:
    """
    Extracts bounded, structured context from a GitHub repository for evaluation by the AI Judge.
    Protects against context bloat and token overflows by truncating large files.
    """

    def __init__(self, github_client: Optional[GitHubClient] = None):
        self.github_client = github_client or GitHubClient()

    async def extract_context(
        self,
        repo_data: Dict[str, Any],
        max_tokens_per_repo: int = 12000,
    ) -> Dict[str, Any]:
        name = repo_data.get("name", "unknown")
        owner = "unknown"
        if "owner" in repo_data and isinstance(repo_data["owner"], dict):
            owner = repo_data["owner"].get("login", "unknown")
        elif "full_name" in repo_data and "/" in repo_data["full_name"]:
            owner = repo_data["full_name"].split("/")[0]

        default_branch = repo_data.get("default_branch", "main")

        # Estimate character budget: 1 token ~ 3.5 chars, budget conservatively
        char_budget = max(4000, max_tokens_per_repo * 3)

        # 1. Fetch README
        readme_content = None
        for r_name in ["README.md", "readme.md", "README"]:
            readme_content = await self.github_client.get_repository_file_content(
                owner, name, r_name, ref=default_branch
            )
            if readme_content:
                break

        if not readme_content:
            # Deterministic synthetic readme for mock repos
            readme_content = (
                f"# {name}\n\n{repo_data.get('description', '')}\n\n"
                f"Primary Language: {repo_data.get('language', 'Unknown')}\n"
            )

        # Truncate README to max 4000 characters
        readme_excerpt = readme_content[:4000] if readme_content else None

        # 2. Fetch Manifests
        manifests = {}
        for manifest_file in COMMON_MANIFESTS:
            content = await self.github_client.get_repository_file_content(
                owner, name, manifest_file, ref=default_branch
            )
            if content:
                manifests[manifest_file] = content[:2500]

        # 3. Fetch Key Files (docker-compose, etc.)
        key_files = {}
        for k_file in COMMON_KEY_FILES:
            content = await self.github_client.get_repository_file_content(
                owner, name, k_file, ref=default_branch
            )
            if content:
                key_files[k_file] = content[:2500]

        # 4. Directory tree representation (in real repos or mock)
        directory_tree = [
            "src/",
            "tests/",
            "README.md",
        ]
        for m in manifests.keys():
            if m not in directory_tree:
                directory_tree.append(m)
        for k in key_files.keys():
            if k not in directory_tree:
                directory_tree.append(k)

        context = {
            "name": name,
            "owner": owner,
            "full_name": repo_data.get("full_name", f"{owner}/{name}"),
            "html_url": repo_data.get("html_url", f"https://github.com/{owner}/{name}"),
            "description": repo_data.get("description"),
            "primary_language": repo_data.get("language"),
            "stars": repo_data.get("stargazers_count", 0),
            "forks": repo_data.get("forks_count", 0),
            "last_commit_sha": repo_data.get("last_commit_sha", "sha_default_000"),
            "default_branch": default_branch,
            "directory_tree": directory_tree[:100],
            "manifests": manifests,
            "key_files": key_files,
            "readme_excerpt": readme_excerpt,
        }

        return context
