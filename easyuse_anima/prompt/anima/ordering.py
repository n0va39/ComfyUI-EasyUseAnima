"""Shared tag classification and model-specific positive prompt order."""

from __future__ import annotations

import re
from types import MappingProxyType

from .models import TagInfo, TagSection, TagToken
from .normalize import lookup_key

QUALITY_TAGS = frozenset(
    {
        "masterpiece",
        "best quality",
        "great quality",
        "good quality",
        "high quality",
        "normal quality",
        "average quality",
        "low quality",
        "bad quality",
        "worst quality",
        "high score",
        "great score",
        "good score",
        "average score",
        "bad score",
        "low score",
        "score_9",
        "score_8",
        "score_7",
        "score_7:",
        "score_6",
        "score_5",
        "score_4",
        "very aesthetic",
        "aesthetic",
        "displeasing",
        "very displeasing",
    }
)
META_TAGS = frozenset(
    {
        "highres",
        "absurdres",
        "lowres",
        "official art",
        "scan",
        "source anime",
        "source pony",
        "source furry",
        "source cartoon",
    }
)
YEAR_TAGS = frozenset(
    {
        "oldest",
        "old",
        "early",
        "mid",
        "recent",
        "newest",
    }
)
SAFETY_TAGS = frozenset(
    {
        "safe",
        "sensitive",
        "nsfw",
        "questionable",
        "explicit",
        "rating safe",
        "rating questionable",
        "rating explicit",
    }
)
YEAR_TAG_PATTERN = re.compile(r"^year\s+\d+$")

ANIMA_PERSON_COUNT_TAGS = frozenset(
    {
        "solo",
        "no humans",
        "multiple boys",
        "multiple girls",
        "multiple others",
        "1boy",
        "2boys",
        "3boys",
        "4boys",
        "5boys",
        "6+boys",
        "1girl",
        "2girls",
        "3girls",
        "4girls",
        "5girls",
        "6+girls",
        "1other",
        "2others",
        "3others",
        "4others",
        "5others",
        "6+others",
    }
)

MOSS_TAGS = "MOSS-Image (tags)"
# Only move sections specified by the model card. Everything else keeps its
# relative position among general tags, including custom triggers.
MODEL_TAG_ORDERS = {
    "Anima": "quality meta year safety count character copyright artist general",
    MOSS_TAGS: "quality score meta year character copyright artist general",
    "NoobAI-XL 1.0": "quality year meta safety count character copyright artist general",
    "Animagine XL 4.0": "count character copyright safety general quality meta",
    "Kohaku XL Epsilon": "count character copyright artist general quality year meta safety",
}

BUILTIN_TAG_SECTIONS = {
    **{tag: TagSection.QUALITY for tag in QUALITY_TAGS},
    **{tag: TagSection.META for tag in META_TAGS},
    **{tag: TagSection.YEAR for tag in YEAR_TAGS},
    **{tag: TagSection.SAFETY for tag in SAFETY_TAGS},
    **{tag: TagSection.COUNT for tag in ANIMA_PERSON_COUNT_TAGS},
}

CATEGORY_TAG_SECTIONS = MappingProxyType({
    "quality": TagSection.QUALITY,
    "품질": TagSection.QUALITY,
    "meta": TagSection.META,
    "메타": TagSection.META,
    "year": TagSection.YEAR,
    "연도": TagSection.YEAR,
    "safety": TagSection.SAFETY,
    "등급": TagSection.SAFETY,
    "count": TagSection.COUNT,
    "인원수": TagSection.COUNT,
    "character": TagSection.CHARACTER,
    "캐릭터": TagSection.CHARACTER,
    "copyright": TagSection.COPYRIGHT,
    "작품": TagSection.COPYRIGHT,
    "미디어": TagSection.COPYRIGHT,
    "artist": TagSection.ARTIST,
    "작가": TagSection.ARTIST,
    "general": TagSection.GENERAL,
    "일반": TagSection.GENERAL,
})


def builtin_tag_section(tag: str) -> TagSection | None:
    key = lookup_key(tag)
    if key in BUILTIN_TAG_SECTIONS:
        return BUILTIN_TAG_SECTIONS[key]
    if YEAR_TAG_PATTERN.match(key):
        return TagSection.YEAR
    return None


def category_tag_section(category: str) -> TagSection | None:
    return CATEGORY_TAG_SECTIONS.get(str(category or "").strip().casefold())


def classify_tag(tag: str, info: TagInfo | None = None) -> TagSection:
    section = builtin_tag_section(tag)
    if section is not None:
        return section
    if tag.strip().startswith("@"):
        return TagSection.ARTIST

    category_path = info.category_path if info else ()
    root = category_path[0] if category_path else ""
    if root == "인물" and any(part == "인원수" for part in category_path):
        return TagSection.COUNT
    category_section = category_tag_section(root)
    if category_section is not None:
        return category_section
    return TagSection.GENERAL if info is not None else TagSection.UNKNOWN


def order_prompt_tokens(tokens: list[TagToken], model: str) -> None:
    order = {name: index for index, name in enumerate(MODEL_TAG_ORDERS[model].split())}

    def rank(token: TagToken) -> int:
        section = token.section.value
        if model == MOSS_TAGS and section == "quality" and (
            token.lookup_key.endswith(" score") or token.lookup_key.startswith("score_")
        ):
            section = "score"
        return order.get(section, order["general"])

    tokens.sort(key=rank)
