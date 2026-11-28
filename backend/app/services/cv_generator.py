from argparse import ArgumentParser
from pathlib import Path
from shutil import copyfile

from app.services.portfolio_profile import OWNER_CV_URL


PUBLIC_CV = Path(__file__).resolve().parents[3] / "frontend" / "public" / OWNER_CV_URL.lstrip("/")


def generate_all_cvs(output_dir: str | Path | None = None) -> dict[str, str]:
    """Copies the reviewed CV when an export directory is provided."""
    if not PUBLIC_CV.is_file():
        raise FileNotFoundError(PUBLIC_CV)

    destination = PUBLIC_CV if output_dir is None else Path(output_dir).resolve() / PUBLIC_CV.name
    if destination != PUBLIC_CV:
        destination.parent.mkdir(parents=True, exist_ok=True)
        copyfile(PUBLIC_CV, destination)

    return {"pt": str(destination), "en": str(destination)}


if __name__ == "__main__":
    parser = ArgumentParser(description="Locate or export the portfolio's reviewed CV.")
    parser.add_argument("--output-dir", type=Path)
    args = parser.parse_args()
    print(generate_all_cvs(args.output_dir)["pt"])
