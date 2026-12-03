import json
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
    "Pipfile",
    "setup.py",
    "composer.json",
]

COMMON_KEY_FILES = [
    "docker-compose.yml",
    "docker-compose.yaml",
    "Dockerfile",
    "architecture.md",
    "ARCHITECTURE.md",
]

NOISE_DIR_NAMES = {
    ".git",
    "node_modules",
    ".venv",
    "venv",
    "env",
    "dist",
    "build",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".next",
    ".nuxt",
    ".turbo",
    ".cache",
    "target",
    "vendor",
    ".idea",
    ".vscode",
    "coverage",
}

NOISE_EXTENSIONS = {
    # Images & Media
    ".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".webp", ".bmp", ".tiff", ".psd", ".ai",
    ".mp4", ".mp3", ".wav", ".mov", ".avi", ".mkv", ".webm",
    # Fonts
    ".woff", ".woff2", ".ttf", ".eot", ".otf",
    # Binaries, Archives & Compiled
    ".zip", ".tar", ".gz", ".tgz", ".7z", ".rar",
    ".exe", ".dll", ".so", ".dylib", ".bin",
    ".pyc", ".pyo", ".pyd", ".class", ".jar", ".war", ".ear", ".o", ".a",
    # Documents, DB & Minified
    ".pdf", ".sqlite", ".sqlite3", ".db", ".parquet",
    ".min.js", ".min.css", ".map",
}

LOCKFILE_NAMES = {
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
    "poetry.lock",
    "cargo.lock",
    "gemfile.lock",
    "composer.lock",
    "pipfile.lock",
    "flake.lock",
}

CODE_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".go", ".rs",
    ".java", ".kt", ".cs", ".cpp", ".c", ".rb", ".php",
    ".scala", ".swift",
}

TRUNCATION_MARKER = "\n# ... [TRUNCATED DUE TO TOKEN BUDGET] ...\n"


def is_noise_path(path: str, size: Optional[int] = None) -> bool:
    """
    Identifies noise files and directories that should be excluded from repo context:
    - .git, node_modules, .venv, dist, build, cache dirs
    - lockfiles (package-lock.json, poetry.lock, etc.)
    - binaries, compiled files, media, and images
    - files larger than 100KB (102400 bytes)
    """
    if not path:
        return True

    if size is not None and size > 100 * 1024:
        return True

    norm_path = path.replace("\\", "/").strip("/")
    parts = norm_path.split("/")

    # Check directory components
    for part in parts[:-1]:
        if part.lower() in NOISE_DIR_NAMES:
            return True

    filename = parts[-1].lower()

    # Check if the file itself matches noise directory name
    if filename in NOISE_DIR_NAMES:
        return True

    # Check lockfiles
    if filename in LOCKFILE_NAMES or filename.endswith(".lock"):
        return True

    # Check noisy extensions
    for ext in NOISE_EXTENSIONS:
        if filename.endswith(ext):
            return True

    return False


class ContextExtractor:
    """
    Extracts bounded, structured context from a GitHub repository for evaluation by the AI Judge.
    Uses recursive Git tree, sanitizes noise, discovers multi-level manifests, and samples code
    across entrypoints, core services, and tests under strict token/character budgets.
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

        # Strict token ceiling: 1 token ~ 3.5 chars
        total_char_budget = max(4000, int(max_tokens_per_repo * 3.5))

        # Estimate base overhead (repo metadata + json structure)
        JSON_OVERHEAD = 600
        remaining_budget = max(0, total_char_budget - JSON_OVERHEAD)

        # 1. Fetch Recursive Git Tree and sanitize noise
        raw_tree = await self.github_client.get_repository_tree(owner, name, branch=default_branch)
        clean_paths: List[str] = []
        for item in raw_tree:
            path = item.get("path", "")
            item_type = item.get("type", "blob")
            size = item.get("size")
            if item_type == "blob" and not is_noise_path(path, size):
                clean_paths.append(path)

        # 2. Fetch README
        readme_content = None
        readme_path = None
        for r_name in ["README.md", "readme.md", "README"]:
            readme_content = await self.github_client.get_repository_file_content(
                owner, name, r_name, ref=default_branch
            )
            if readme_content:
                readme_path = r_name
                break

        if not readme_content:
            # Deterministic synthetic readme for mock repos
            readme_content = (
                f"# {name}\n\n{repo_data.get('description', '')}\n\n"
                f"Primary Language: {repo_data.get('language', 'Unknown')}\n"
            )

        readme_limit = min(4000, remaining_budget)
        readme_excerpt = readme_content[:readme_limit] if readme_content and readme_limit > 0 else None
        if readme_excerpt:
            remaining_budget -= len(readme_excerpt)

        # 3. Discover Manifests at any folder level (max 1500 chars/manifest, max 6000 chars total)
        # AR-020: Probing fallback ONLY if clean_paths is empty (git tree failed)
        manifest_names_lower = {m.lower() for m in COMMON_MANIFESTS}
        if clean_paths:
            candidate_manifests = [
                p for p in clean_paths if p.split("/")[-1].lower() in manifest_names_lower
            ]
        else:
            candidate_manifests = [m for m in COMMON_MANIFESTS]

        # Sort candidate manifests: root manifests first, then by depth and name
        candidate_manifests.sort(key=lambda p: (p.count("/"), p))

        manifests: Dict[str, str] = {}
        total_manifest_chars = 0
        MAX_MANIFEST_TOTAL_CHARS = 6000
        MAX_PER_MANIFEST_CHARS = 1500
        manifest_char_ceiling = min(MAX_MANIFEST_TOTAL_CHARS, remaining_budget)

        # AR-022: Limit candidate manifests iteration to at most 10
        for m_path in candidate_manifests[:10]:
            if remaining_budget <= 0 or total_manifest_chars >= manifest_char_ceiling:
                break
            content = await self.github_client.get_repository_file_content(
                owner, name, m_path, ref=default_branch
            )
            if content:
                remaining_manifest_allowance = min(
                    MAX_PER_MANIFEST_CHARS,
                    manifest_char_ceiling - total_manifest_chars,
                    remaining_budget,
                )
                if remaining_manifest_allowance <= 0:
                    break
                truncated = content[:remaining_manifest_allowance]
                manifests[m_path] = truncated
                total_manifest_chars += len(truncated)
                remaining_budget -= (len(truncated) + len(m_path) + 10)

        # 4. Discover Key Files (docker-compose, Dockerfile, architecture docs)
        # AR-020: Probing fallback ONLY if clean_paths is empty
        key_names_lower = {k.lower() for k in COMMON_KEY_FILES}
        if clean_paths:
            candidate_key_files = [
                p for p in clean_paths if p.split("/")[-1].lower() in key_names_lower
            ]
        else:
            candidate_key_files = [k for k in COMMON_KEY_FILES]
        candidate_key_files.sort(key=lambda p: (p.count("/"), p))

        key_files: Dict[str, str] = {}
        for k_path in candidate_key_files[:5]:
            if remaining_budget <= 0:
                break
            content = await self.github_client.get_repository_file_content(
                owner, name, k_path, ref=default_branch
            )
            if content:
                key_limit = min(2500, remaining_budget)
                if key_limit <= 0:
                    break
                truncated = content[:key_limit]
                key_files[k_path] = truncated
                remaining_budget -= (len(truncated) + len(k_path) + 10)

        # 5. Clean directory tree representation (limit 150, fallback if empty)
        directory_tree: List[str] = []
        if clean_paths:
            for p in clean_paths[:150]:
                path_cost = len(p) + 4
                if remaining_budget <= path_cost:
                    break
                directory_tree.append(p)
                remaining_budget -= path_cost
        else:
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
            tree_cost = sum(len(p) + 4 for p in directory_tree)
            remaining_budget = max(0, remaining_budget - tree_cost)

        # 6. Surgical Code Sampling in 3 Buckets (entrypoints, core services/models, tests)
        code_candidates = [
            p for p in clean_paths
            if any(p.lower().endswith(ext) for ext in CODE_EXTENSIONS)
            and p not in manifests
            and p not in key_files
            and not p.split("/")[-1].lower().startswith("readme")
        ]

        entrypoint_bucket: List[str] = []
        core_bucket: List[str] = []
        test_bucket: List[str] = []

        for p in code_candidates:
            p_lower = p.lower()
            base_lower = p.split("/")[-1].lower()
            base_stem = base_lower.rsplit(".", 1)[0]

            # Bucket 3: Tests
            if (
                "/tests/" in f"/{p_lower}"
                or "/test/" in f"/{p_lower}"
                or "/__tests__/" in f"/{p_lower}"
                or base_lower.startswith("test_")
                or base_lower.endswith("_test.py")
                or base_lower.endswith("_test.go")
                or ".test." in base_lower
                or ".spec." in base_lower
            ):
                test_bucket.append(p)
                continue

            # Bucket 1: Entrypoints
            if (
                base_stem in ("main", "app", "index", "server", "cli", "manage", "entrypoint")
                or "/cmd/" in f"/{p_lower}"
                or base_lower in ("app.tsx", "app.jsx")
            ):
                entrypoint_bucket.append(p)
                continue

            # Bucket 2: Core services, models, domain, engine, pipeline
            core_bucket.append(p)

        selected_code_files = entrypoint_bucket[:2] + core_bucket[:3] + test_bucket[:2]

        # AR-018: Cumulative remaining budget for code samples (never force max(2000, ...))
        code_budget = max(0, remaining_budget)

        code_samples: Dict[str, str] = {}
        total_code_chars = 0

        for f_path in selected_code_files:
            if total_code_chars >= code_budget:
                break
            remaining = code_budget - total_code_chars
            if remaining <= 0:
                break

            raw_content = await self.github_client.get_repository_file_content(
                owner, name, f_path, ref=default_branch
            )
            if not raw_content:
                continue

            per_file_limit = min(2500, remaining)
            if per_file_limit <= 0:
                break

            if len(raw_content) > per_file_limit:
                cutoff = max(0, per_file_limit - len(TRUNCATION_MARKER))
                sample_text = raw_content[:cutoff] + TRUNCATION_MARKER
            else:
                sample_text = raw_content

            code_samples[f_path] = sample_text
            total_code_chars += len(sample_text)
            remaining_budget -= (len(sample_text) + len(f_path) + 10)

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
            "directory_tree": directory_tree,
            "manifests": manifests,
            "key_files": key_files,
            "code_samples": code_samples,
            "readme_excerpt": readme_excerpt,
            "readme_path": readme_path if readme_excerpt else None,
        }

        # AR-018: Final hard ceiling guarantee on serialized context
        while len(json.dumps(context, ensure_ascii=False)) > total_char_budget:
            excess = len(json.dumps(context, ensure_ascii=False)) - total_char_budget
            if context["code_samples"]:
                last_key = list(context["code_samples"].keys())[-1]
                curr_val = context["code_samples"][last_key]
                if len(curr_val) > excess + len(TRUNCATION_MARKER):
                    context["code_samples"][last_key] = curr_val[:-(excess + len(TRUNCATION_MARKER))] + TRUNCATION_MARKER
                else:
                    del context["code_samples"][last_key]
                continue
            if context["key_files"]:
                last_key = list(context["key_files"].keys())[-1]
                del context["key_files"][last_key]
                continue
            if context["manifests"]:
                last_key = list(context["manifests"].keys())[-1]
                del context["manifests"][last_key]
                continue
            if len(context["directory_tree"]) > 5:
                context["directory_tree"].pop()
                continue
            if context["readme_excerpt"]:
                curr_readme = context["readme_excerpt"]
                if len(curr_readme) > excess:
                    context["readme_excerpt"] = curr_readme[:-excess]
                else:
                    context["readme_excerpt"] = None
                    context["readme_path"] = None
                continue
            break

        return context
