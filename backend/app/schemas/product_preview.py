import re
import unicodedata
from typing import Annotated, Generic, Literal, TypeVar

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints, ValidationError


def _plain_text(value: str) -> str:
    if any(unicodedata.category(char) in {"Cc", "Cf", "Cs"} for char in value):
        raise ValueError("Preview text must stay on one line without control characters.")
    if any(char in value for char in "<>`") or re.search(
        r"(?:\w+://|\b(?:data|javascript|vbscript|file|mailto):)", value, re.IGNORECASE
    ):
        raise ValueError("Preview text must not contain markup, code, or URLs.")
    return value


def _repository_path(value: str) -> str:
    _plain_text(value)
    if any(char in value for char in "\\:?#%") or any(
        part in {"", ".", ".."} for part in value.split("/")
    ):
        raise ValueError("Use a relative path to a repository file.")
    return value


TitleText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=52), AfterValidator(_plain_text)]
LabelText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=36), AfterValidator(_plain_text)]
ValueText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=92), AfterValidator(_plain_text)]
SourcePath = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160), AfterValidator(_repository_path)]
Text = TypeVar("Text", bound=str)


def normalize_preview_excerpt(value: object) -> object:
    return " ".join(value.split()) if isinstance(value, str) else value


class LocalizedPreviewText(BaseModel, Generic[Text]):
    model_config = ConfigDict(extra="forbid")

    pt: Text
    en: Text


class ProductPreviewItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    label: LocalizedPreviewText[LabelText]
    value: LocalizedPreviewText[ValueText]


class ProductPreviewSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: Literal["workflow", "dashboard", "conversation", "terminal", "workspace"]
    title: LocalizedPreviewText[TitleText]
    items: list[ProductPreviewItem] = Field(min_length=2, max_length=4)
    source_path: SourcePath


class JudgeProductPreview(ProductPreviewSchema):
    source_excerpt: Annotated[
        str,
        StringConstraints(min_length=12, max_length=160),
        BeforeValidator(normalize_preview_excerpt),
    ]


def parse_product_preview(value: object) -> ProductPreviewSchema | None:
    if value is None:
        return None
    try:
        return ProductPreviewSchema.model_validate(value)
    except ValidationError:
        return None
