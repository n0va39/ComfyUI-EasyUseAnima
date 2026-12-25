from __future__ import annotations

import json
import unittest
from dataclasses import replace
from types import SimpleNamespace
from unittest.mock import Mock, patch

from easyuse_anima.aio import legacy_generation
from easyuse_anima.aio.generation_normalization import (
    _normalize_aio_generation_settings,
)
from easyuse_anima.aio.generation_pipeline import (
    ConditioningBundle,
    GenerationRequest,
    GenerationStage,
    GenerationState,
    PromptExecutionData,
    ResourceBundle,
    WorkflowContext,
)
from easyuse_anima.aio.generation_settings import (
    _aio_generation_config_from_dict,
)
from easyuse_anima.aio.generation_upscale_stage import (
    AIOUpscaleStage,
    UpscaleRuntime,
)
from easyuse_anima.image.geometry import _image_tensor_size
from easyuse_anima.infrastructure.comfy.capabilities import _require_custom_node_class


def _request(
    *,
    upscale_enabled: bool,
    intermediate_preview: bool = False,
    upscale_backend: str = "usdu",
    negpip_mode: str = "off",
) -> GenerationRequest:
    normalized = _normalize_aio_generation_settings(json.dumps({
        "negpip": {"mode": negpip_mode},
        "upscale": {
            "enabled": upscale_enabled,
            "backend": upscale_backend,
        },
        "preview": {"intermediate_images": intermediate_preview},
    }))
    return GenerationRequest(
        config=_aio_generation_config_from_dict(normalized),
        prompts=PromptExecutionData(
            prompt_data={"positive_prompt": "prompt"},
            positive_prompt="prompt",
            negative_prompt="negative",
            quality_tags="quality",
            quality_negative="quality-negative",
            metadata_positive_prompt="metadata prompt",
            metadata_negative_prompt="metadata negative",
            use_anima_mod_guidance=True,
            use_negative_anima_mod_guidance=True,
        ),
        resources=ResourceBundle(
            base_model="base-model",
            base_clip="base-clip",
            model_with_lora="lora-model",
            model="upscale-model",
            clip="clip",
            vae="vae",
            applied_loras=({"name": "style.safetensors"},),
        ),
        conditioning=ConditioningBundle(
            positive="positive-conditioning",
            negative="negative-conditioning",
        ),
        workflow=WorkflowContext(
            input_context={"schema": "input-settings"},
            lora_stack=(),
            workflow_prompt=None,
            extra_pnginfo=None,
            unique_id="node-7",
            cache_scope="node-7",
        ),
    )


def _state() -> GenerationState:
    return GenerationState(
        latent="detailer-latent",
        image="detailer-image",
        width=64,
        height=96,
    )


class AIOUpscaleStageTests(unittest.TestCase):
    def test_turbo_overrides_only_usdu_runtime_cfg_and_preserves_saved_values(self):
        observations: list[tuple[str, float, float, str]] = []

        for backend in ("usdu", "resshift", "rtx_vsr"):
            with self.subTest(backend=backend):
                request = _request(
                    upscale_enabled=True,
                    upscale_backend=backend,
                    negpip_mode="turbo",
                )
                saved_sampler_cfg = request.config.sampler.to_dict()["cfg"]
                saved_upscale_cfg = request.config.upscale.to_dict()["cfg"]

                def run_upscale(*args, **kwargs):
                    observations.append(
                        (
                            backend,
                            args[6]["cfg"],
                            args[7]["cfg"],
                            kwargs["negpip_mode"],
                        )
                    )
                    return args[5], {"enabled": False, "backend": backend}

                AIOUpscaleStage(
                    runtime=UpscaleRuntime(
                        run_upscale=run_upscale,
                        image_size=lambda *_args: (64, 96),
                        encode_image=lambda *_args: "unused",
                    ),
                    exclude_positive_quality=False,
                    exclude_negative_quality=False,
                ).run(request, _state())

                self.assertEqual(
                    request.config.sampler.to_dict()["cfg"],
                    saved_sampler_cfg,
                )
                self.assertEqual(
                    request.config.upscale.to_dict()["cfg"],
                    saved_upscale_cfg,
                )

        self.assertEqual(
            observations,
            [
                ("usdu", 1.0, 1.0, "turbo"),
                ("resshift", 5.0, 8.0, "turbo"),
                ("rtx_vsr", 5.0, 8.0, "turbo"),
            ],
        )

    def test_rtx_vsr_uses_v3_dynamic_combo_and_reencodes_the_returned_batch(self):
        request = _request(upscale_enabled=True, upscale_backend="rtx_vsr", intermediate_preview=True)
        options = {
            "quality": "HIGHBITRATE_HIGH",
            "strength": 0.0,
            "image_encoding": "10-bit RGB (RGB10A2)",
        }
        settings = request.config.to_dict()
        settings["upscale"].update({"scale_by": 1.33, "rtx_vsr": {**options, "unknown": 17}})
        request = replace(request, config=_aio_generation_config_from_dict(
            _normalize_aio_generation_settings(settings)
        ))
        source = SimpleNamespace(shape=(2, 96, 64, 4))
        output = SimpleNamespace(shape=(2, 128, 88, 4))
        execute = Mock(return_value=SimpleNamespace(result=(output,)))
        state = replace(_state(), image=source)
        encode = Mock(return_value="rtx-latent")
        preview = Mock()
        stage = AIOUpscaleStage(
            runtime=UpscaleRuntime(
                run_upscale=legacy_generation._run_aio_upscale_stage,
                image_size=_image_tensor_size,
                encode_image=encode,
            ),
            exclude_positive_quality=False, exclude_negative_quality=False,
            add_preview=preview,
        )
        with patch.object(
            legacy_generation, "_require_custom_node_class", return_value=SimpleNamespace(execute=execute),
        ) as require:
            stage.run(request, state)
        require.assert_called_once()
        self.assertEqual(require.call_args.args[0], "RTXVideoSuperResolution")
        execute.assert_called_once_with(
            images=source, resize_type={"resize_type": "scale by multiplier", "scale": 1.33}, **options,
        )
        encode.assert_called_once_with("vae", output)
        preview.assert_called_once_with("upscale", output)
        self.assertIs(state.image, output)
        self.assertEqual((state.width, state.height, state.latent), (88, 128, "rtx-latent"))
        self.assertEqual(state.metadata["upscale"], {
            "enabled": True, "backend": "rtx_vsr", "scale_by": 1.33,
            "width": 88, "height": 128, **options,
        })

    def test_rtx_vsr_disabled_or_unavailable_never_runs_another_backend(self):
        image = SimpleNamespace(shape=(1, 96, 64, 3))
        settings = _request(upscale_enabled=False, upscale_backend="rtx_vsr").config.upscale.to_dict()

        def dispatch():
            return legacy_generation._run_aio_upscale_stage(None, None, None, None, None, image, {}, settings)

        def unavailable(*args):
            return _require_custom_node_class(*args, find_node_class=lambda _: None)

        with (
            patch.object(legacy_generation, "_require_custom_node_class", side_effect=unavailable) as require,
            patch.object(legacy_generation, "_run_aio_usdu_upscale_stage") as usdu,
            patch.object(legacy_generation, "_run_aio_resshift_upscale_stage") as resshift,
        ):
            self.assertEqual(dispatch(), (image, {"enabled": False}))
            require.assert_not_called()
            settings["enabled"] = True
            with self.assertRaisesRegex(RuntimeError, "RTXVideoSuperResolution.*ComfyUI Nvidia VFX Nodes"):
                dispatch()
            require.side_effect = None
            require.return_value = object()
            with self.assertRaisesRegex(RuntimeError, "V3 execute"):
                dispatch()
            execute = Mock(side_effect=RuntimeError("CUDA device unavailable"))
            require.return_value = SimpleNamespace(execute=execute)
            with self.assertRaisesRegex(RuntimeError, "CUDA device unavailable"):
                dispatch()
            execute.side_effect = None
            for values in ((), (None,), (image, image), (SimpleNamespace(shape=(2, 192, 128, 3)),)):
                with self.subTest(values=values):
                    execute.return_value = SimpleNamespace(result=values)
                    with self.assertRaisesRegex(RuntimeError, "invalid IMAGE"):
                        dispatch()
            usdu.assert_not_called()
            resshift.assert_not_called()

    def test_disabled_stage_preserves_identity_dimensions_and_metadata(self):
        calls: list[tuple[tuple[object, ...], dict[str, object]]] = []

        def run_upscale(*args, **kwargs):
            calls.append((args, kwargs))
            return args[5], {"enabled": False}

        def unexpected(*_args):
            self.fail("disabled Upscale must not run post-dispatch work")

        stage: GenerationStage = AIOUpscaleStage(
            runtime=UpscaleRuntime(
                run_upscale=run_upscale,
                image_size=unexpected,
                encode_image=unexpected,
            ),
            exclude_positive_quality=False,
            exclude_negative_quality=False,
        )
        state = _state()
        request = _request(upscale_enabled=False)

        stage.validate(request, {})
        stage.run(request, state)

        self.assertEqual(len(calls), 1)
        args, kwargs = calls[0]
        self.assertEqual(
            args[:6],
            (
                "upscale-model",
                "clip",
                "vae",
                "positive-conditioning",
                "negative-conditioning",
                "detailer-image",
            ),
        )
        self.assertEqual(args[6]["backend"], "comfy_ksampler")
        self.assertFalse(args[7]["enabled"])
        self.assertEqual(args[8:11], (
            "quality",
            "quality-negative",
            {"positive_prompt": "prompt"},
        ))
        self.assertEqual(
            kwargs,
            {
                "exclude_positive_quality": False,
                "exclude_negative_quality": False,
                "negpip_mode": "off",
            },
        )
        self.assertEqual(state.latent, "detailer-latent")
        self.assertEqual(state.image, "detailer-image")
        self.assertEqual((state.width, state.height), (64, 96))
        self.assertEqual(state.metadata, {"upscale": {"enabled": False}})

    def test_enabled_stage_transfers_result_metadata_dimensions_latent_and_preview(self):
        trace: list[str] = []
        preview: list[tuple[str, object]] = []

        def run_upscale(*args, **kwargs):
            trace.append("run_upscale")
            self.assertEqual(
                args[:6],
                (
                    "upscale-model",
                    "clip",
                    "vae",
                    "positive-conditioning",
                    "negative-conditioning",
                    "detailer-image",
                ),
            )
            self.assertEqual(args[6]["backend"], "comfy_ksampler")
            self.assertTrue(args[7]["enabled"])
            self.assertEqual(args[8:11], (
                "quality",
                "quality-negative",
                {"positive_prompt": "prompt"},
            ))
            self.assertEqual(
                kwargs,
                {
                    "exclude_positive_quality": True,
                    "exclude_negative_quality": True,
                    "negpip_mode": "off",
                },
            )
            return "upscaled-image", {
                "enabled": True,
                "backend": "usdu",
                "width": 128,
                "height": 192,
            }

        def image_size(image, fallback_width, fallback_height):
            trace.append("image_size")
            self.assertEqual(image, "upscaled-image")
            self.assertEqual((fallback_width, fallback_height), (64, 96))
            return 128, 192

        def encode_image(vae, image):
            trace.append("encode_image")
            self.assertEqual((vae, image), ("vae", "upscaled-image"))
            return "upscaled-latent"

        state = _state()
        AIOUpscaleStage(
            runtime=UpscaleRuntime(
                run_upscale=run_upscale,
                image_size=image_size,
                encode_image=encode_image,
            ),
            exclude_positive_quality=True,
            exclude_negative_quality=True,
            add_preview=lambda name, image: (
                trace.append(f"preview:{name}")
                or preview.append((name, image))
            ),
        ).run(
            _request(
                upscale_enabled=True,
                intermediate_preview=True,
            ),
            state,
        )

        self.assertEqual(
            trace,
            ["run_upscale", "image_size", "encode_image", "preview:upscale"],
        )
        self.assertEqual(state.latent, "upscaled-latent")
        self.assertEqual(state.image, "upscaled-image")
        self.assertEqual((state.width, state.height), (128, 192))
        self.assertEqual(
            state.metadata["upscale"],
            {
                "enabled": True,
                "backend": "usdu",
                "width": 128,
                "height": 192,
            },
        )
        self.assertEqual(preview, [("upscale", "upscaled-image")])

    def test_preview_is_not_published_when_intermediate_preview_is_disabled(self):
        preview: list[tuple[str, object]] = []
        state = _state()

        AIOUpscaleStage(
            runtime=UpscaleRuntime(
                run_upscale=lambda *args, **_kwargs: (
                    "upscaled-image",
                    {"enabled": True},
                ),
                image_size=lambda *_args: (128, 192),
                encode_image=lambda *_args: "upscaled-latent",
            ),
            exclude_positive_quality=False,
            exclude_negative_quality=False,
            add_preview=lambda name, image: preview.append((name, image)),
        ).run(
            _request(upscale_enabled=True),
            state,
        )

        self.assertEqual(preview, [])
        self.assertEqual(state.latent, "upscaled-latent")
        self.assertEqual(state.image, "upscaled-image")

    def test_validation_and_runtime_failures_do_not_publish_partial_state(self):
        request = _request(
            upscale_enabled=True,
            intermediate_preview=True,
        )
        invalid_request = replace(
            request,
            config=replace(request.config, mode="img2img"),
        )

        def assert_unchanged(state):
            self.assertEqual(state.latent, "detailer-latent")
            self.assertEqual(state.image, "detailer-image")
            self.assertEqual((state.width, state.height), (64, 96))
            self.assertEqual(state.metadata, {})

        stage = AIOUpscaleStage(
            runtime=UpscaleRuntime(
                run_upscale=lambda *_args, **_kwargs: (_ for _ in ()).throw(
                    RuntimeError("upscale failed")
                ),
                image_size=lambda *_args: (128, 192),
                encode_image=lambda *_args: "upscaled-latent",
            ),
            exclude_positive_quality=False,
            exclude_negative_quality=False,
        )
        state = _state()
        with self.assertRaisesRegex(RuntimeError, "supports txt2img only"):
            stage.validate(invalid_request, {})
        with self.assertRaisesRegex(RuntimeError, "upscale failed"):
            stage.run(request, state)
        assert_unchanged(state)

        failure_cases = (
            (
                "size failed",
                lambda *_args: (_ for _ in ()).throw(
                    RuntimeError("size failed")
                ),
                lambda *_args: "upscaled-latent",
                None,
            ),
            (
                "encode failed",
                lambda *_args: (128, 192),
                lambda *_args: (_ for _ in ()).throw(
                    RuntimeError("encode failed")
                ),
                None,
            ),
            (
                "preview failed",
                lambda *_args: (128, 192),
                lambda *_args: "upscaled-latent",
                lambda *_args: (_ for _ in ()).throw(
                    RuntimeError("preview failed")
                ),
            ),
        )
        for message, image_size, encode_image, preview in failure_cases:
            with self.subTest(message=message):
                state = _state()
                stage = AIOUpscaleStage(
                    runtime=UpscaleRuntime(
                        run_upscale=lambda *_args, **_kwargs: (
                            "upscaled-image",
                            {"enabled": True},
                        ),
                        image_size=image_size,
                        encode_image=encode_image,
                    ),
                    exclude_positive_quality=False,
                    exclude_negative_quality=False,
                    add_preview=preview,
                )
                with self.assertRaisesRegex(RuntimeError, message):
                    stage.run(request, state)
                assert_unchanged(state)


if __name__ == "__main__":
    unittest.main()
