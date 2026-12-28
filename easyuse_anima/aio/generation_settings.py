# pyright: strict
from __future__ import annotations

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import TypeAlias

from .generation_detailer import AIOGenerationDetailerConfig
from .generation_features import (
    AIOGenerationArtistMixConfig,
    AIOGenerationHighresConfig,
    AIOGenerationModelPatchesConfig,
    AIOGenerationModGuidanceConfig,
    AIOGenerationPostprocessConfig,
    AIOGenerationUpscaleConfig,
)
from .generation_migrations import (
    AIO_GENERATION_MIGRATION_REGISTRY,
    AIO_GENERATION_SETTINGS_CURRENT_VERSION,
    AIOGenerationMigrationRegistry,
    migrate_aio_generation_settings,
)
from .generation_output import AIOGenerationPreviewConfig, AIOGenerationSaveConfig
from .generation_sampling import AIOGenerationSamplerConfig
from .generation_values import (
    ObjectState,
    expect_bool,
    expect_int,
    expect_number,
    expect_object,
    expect_str,
    required,
)
from .negpip import AIOGenerationNegPipConfig

AIOGenerationSettingsNormalizer: TypeAlias = Callable[
    [Mapping[str, object]],
    Mapping[str, object],
]


@dataclass(frozen=True, slots=True)
class MossEncodingConfig:
    state: ObjectState
    layer: str
    prompt_weight: bool
    strength: float

    @classmethod
    def from_value(cls, value: object) -> MossEncodingConfig:
        data = expect_object(value, "moss_encoding")
        return cls(
            ObjectState.from_source(data, ("layer", "prompt_weight", "strength")),
            expect_str(required(data, "layer"), "moss_encoding.layer"),
            expect_bool(required(data, "prompt_weight"), "moss_encoding.prompt_weight"),
            expect_number(required(data, "strength"), "moss_encoding.strength"),
        )

    def to_dict(self) -> dict[str, object]:
        return self.state.compose({
            "layer": self.layer, "prompt_weight": self.prompt_weight, "strength": self.strength,
        })


@dataclass(frozen=True, slots=True)
class AIOGenerationConfig:
    state: ObjectState
    schema: str
    version: int
    mode: str
    model_family: str
    model_settings: ObjectState
    sampler: AIOGenerationSamplerConfig
    negpip: AIOGenerationNegPipConfig
    moss_encoding: MossEncodingConfig
    model_patches: AIOGenerationModelPatchesConfig
    mod_guidance: AIOGenerationModGuidanceConfig
    artist_mix: AIOGenerationArtistMixConfig
    highres: AIOGenerationHighresConfig
    upscale: AIOGenerationUpscaleConfig
    postprocess: AIOGenerationPostprocessConfig
    detailer: AIOGenerationDetailerConfig
    save: AIOGenerationSaveConfig
    preview: AIOGenerationPreviewConfig

    @classmethod
    def from_dict(cls, source: Mapping[str, object]) -> AIOGenerationConfig:
        known = (
            "schema", "version", "mode", "model_family", "model_settings", "sampler", "negpip", "model_patches", "mod_guidance",
            "moss_encoding", "artist_mix", "highres", "upscale", "postprocess", "detailer", "save", "preview",
        )
        return cls(
            state=ObjectState.from_source(source, known),
            schema=expect_str(required(source, "schema"), "schema"),
            version=expect_int(required(source, "version"), "version"),
            mode=expect_str(required(source, "mode"), "mode"),
            model_family=expect_str(required(source, "model_family"), "model_family"),
            model_settings=ObjectState.from_source(
                expect_object(required(source, "model_settings"), "model_settings"), (),
            ),
            sampler=AIOGenerationSamplerConfig.from_value(required(source, "sampler")),
            negpip=AIOGenerationNegPipConfig.from_value(required(source, "negpip")),
            moss_encoding=MossEncodingConfig.from_value(required(source, "moss_encoding")),
            model_patches=AIOGenerationModelPatchesConfig.from_value(required(source, "model_patches")),
            mod_guidance=AIOGenerationModGuidanceConfig.from_value(required(source, "mod_guidance")),
            artist_mix=AIOGenerationArtistMixConfig.from_value(required(source, "artist_mix")),
            highres=AIOGenerationHighresConfig.from_value(required(source, "highres")),
            upscale=AIOGenerationUpscaleConfig.from_value(required(source, "upscale")),
            postprocess=AIOGenerationPostprocessConfig.from_value(required(source, "postprocess")),
            detailer=AIOGenerationDetailerConfig.from_value(required(source, "detailer")),
            save=AIOGenerationSaveConfig.from_value(required(source, "save")),
            preview=AIOGenerationPreviewConfig.from_value(required(source, "preview")),
        )

    def to_dict(self) -> dict[str, object]:
        return self.state.compose({
            "schema": self.schema, "version": self.version, "mode": self.mode,
            "model_family": self.model_family,
            "model_settings": self.model_settings.compose({}),
            "sampler": self.sampler.to_dict(),
            "negpip": self.negpip.to_dict(),
            "moss_encoding": self.moss_encoding.to_dict(),
            "model_patches": self.model_patches.to_dict(),
            "mod_guidance": self.mod_guidance.to_dict(),
            "artist_mix": self.artist_mix.to_dict(), "highres": self.highres.to_dict(),
            "upscale": self.upscale.to_dict(), "postprocess": self.postprocess.to_dict(),
            "detailer": self.detailer.to_dict(), "save": self.save.to_dict(),
            "preview": self.preview.to_dict(),
        })


def _aio_generation_config_from_dict(
    value: Mapping[str, object],
) -> AIOGenerationConfig:
    """Freeze one already-normalized payload into its typed v1 representation."""

    return AIOGenerationConfig.from_dict(value)


def _aio_generation_config_to_dict(
    config: AIOGenerationConfig,
) -> dict[str, object]:
    """Return a new mutable JSON object without sharing nested state."""

    return config.to_dict()


def round_trip_aio_generation_settings(
    value: Mapping[str, object],
) -> dict[str, object]:
    return _aio_generation_config_to_dict(_aio_generation_config_from_dict(value))


def migrate_normalize_and_round_trip_aio_generation_settings(
    value: Mapping[str, object],
    *,
    normalize: AIOGenerationSettingsNormalizer,
    registry: AIOGenerationMigrationRegistry = AIO_GENERATION_MIGRATION_REGISTRY,
) -> dict[str, object]:
    """Compose the strict pure contract without changing existing runtime callers."""

    migrated = migrate_aio_generation_settings(
        value,
        target_version=AIO_GENERATION_SETTINGS_CURRENT_VERSION,
        registry=registry,
    )
    return round_trip_aio_generation_settings(normalize(migrated))


__all__ = ()
