"""Positive text encoding for native MOSS-Image in AiO and standalone workflows.

The layer selection adapts MossYume L32 Text Encode (Apache-2.0).
See third_party/mossyume-l32 for attribution and changes. Phrase weights
use character offsets and native ComfyUI conditioning and diffusion hooks.
"""

from __future__ import annotations

import math
import re
import unicodedata
from dataclasses import dataclass
from typing import Any

from ..prompt.artist_mix_config import effective_artist_mode
from .generation_settings import AIOGenerationConfig, MossEncodingConfig

_VALUE_SCALE = "easyuse_moss_value_scale"
_NUMBER = r"[+-]?(?:\d+(?:\.\d*)?|\.\d+)"
_PHRASE = re.compile(rf"(?<!\\)\(([^()]+?):({_NUMBER})\)")
_ALTERNATIVES = re.compile(r'(?<!\\)\[([^\[\]{}"]*\|[^\[\]{}"]*)\]')


def active_moss_encoding(config: AIOGenerationConfig, prompt_data=None) -> MossEncodingConfig | None:
    options = config.moss_encoding
    if config.model_family != "moss_image" or (options.layer == "off" and not options.prompt_weight):
        return None
    if options.prompt_weight and config.negpip.mode != "off":
        raise ValueError("[EasyUseAnima] NegPip and MOSS Prompt Weight both parse phrase weights. Choose one.")
    # Exact branches retain their own token metadata. A tensor blend can pad or
    # reorder tokens while copying just one branch's attention bias / value scales.
    if options.prompt_weight and effective_artist_mode(config.artist_mix.mode, prompt_data or {}) not in (
        "off", "prompt", "exact", "composite_exact", "late_exact",
    ):
        raise ValueError("[EasyUseAnima] MOSS Prompt Weight needs separate token weights per Artist Mix branch. "
                         "Use Off, Prompt, Exact, Composite Exact or Late Exact.")
    return options


def _alternatives(text):
    """Expand parallel groups in order. Shorter lists repeat, with no Cartesian product."""
    chunks = _ALTERNATIVES.split(text)
    groups = []
    for chunk in chunks[1::2]:
        choices = []
        for option in chunk.split("|"):
            candidate = option.strip()
            body, sep, suffix = candidate.rpartition(":")
            if sep and re.fullmatch(_NUMBER, suffix):
                choices.append((body, float(suffix)))
            else:
                choices.append((candidate, 0.0))
        groups.append(choices)
    for index in range(max((len(g) for g in groups), default=1)):
        bias = 0.0
        for slot, choices in enumerate(groups):
            chunks[2 * slot + 1], delta = choices[index % len(choices)]
            bias += delta
        yield "".join(chunks), bias


def _strip_weights(text, strength):
    parts, spans = [], []
    last = length = 0
    for match in _PHRASE.finditer(text):
        prefix = text[last:match.start()]
        phrase, number = match.groups()
        parts.extend((prefix, phrase))
        start = length + len(prefix)
        length = start + len(phrase)
        effect = (float(number) - 1.0) * strength
        if effect:
            spans.append((start, length, effect))
        last = match.end()
    parts.append(text[last:])
    return "".join(parts), spans


def _token_effects(clip, ids, text, spans, bias):
    """Map only marked occurrences, even when an unmarked phrase has the same IDs."""
    biases = [bias] * len(ids)
    scales = [1.0] * len(ids)
    if spans:
        tokenizer = clip.tokenizer.qwen35_9b.tokenizer.tokenizer
        chat = tokenizer.decode(ids, skip_special_tokens=False)
        encoded = tokenizer.encode(chat, add_special_tokens=False)
        offset = chat.find(text) if text.startswith("<|im_start|>") else chat.find("\n" + text + "<|im_end|>")
        if offset < 0 or list(encoded.ids) != ids:
            raise ValueError("[EasyUseAnima] Cannot align MOSS weights with the Qwen chat template.")
        if not text.startswith("<|im_start|>"):
            offset += 1
        for start, end, effect in spans:
            for index, (left, right) in enumerate(encoded.offsets):
                if right <= offset + start or left >= offset + end:
                    continue
                if effect > 0:
                    biases[index] += 2 * effect
                else:
                    scales[index] *= 1 + effect
    if any(not math.isfinite(v) or abs(v) > 3.4028234e38 for v in biases + scales):
        raise ValueError("[EasyUseAnima] MOSS weight or blend offset is out of range.")
    return biases, scales


def _encode_layers(clip, tokens, layer, length):
    if layer == "off":
        return clip.encode_from_tokens_scheduled(tokens)
    view = clip.clone()
    encoder = view.patcher.get_model_object("qwen35_9b")
    if getattr(encoder, "num_layers", None) != 32 or getattr(encoder, "layer_norm_hidden_state", True):
        raise ValueError("[EasyUseAnima] MOSS L32 requires raw layer outputs from Qwen3.5 9B.")
    layers = [32] if layer == "l32" else [31, 32]
    view.clip_layer(layers)
    try:
        result = []
        for tensor, info in view.encode_from_tokens_scheduled(tokens):
            if tuple(tensor.shape[1:]) != (len(layers), length, 4096):
                raise ValueError("[EasyUseAnima] Unexpected MOSS layer outputs. Check ComfyUI and Qwen3.5 9B.")
            hidden = tensor[:, -1]
            if len(layers) == 2:
                hidden = tensor[:, 0] + (hidden - tensor[:, 0]) * 1.23
            result.append([encoder.transformer.model.norm(hidden), info])
        return result
    finally:
        # clone() isolates layer_idx, but both CLIPs share the encoder itself.
        view.cond_stage_model.reset_clip_options()


@dataclass
class _Sequence:
    tokens: dict
    layer: str
    biases: list[float]
    scales: list[float]


def _combine(sequences, encoded):
    import torch  # pyright: ignore[reportMissingImports]

    if not encoded[0] or any(len(part) != len(encoded[0]) for part in encoded):
        raise ValueError("[EasyUseAnima] MOSS blend requires matching nonempty CLIP schedules.")
    values = [v for seq in sequences for v in seq.scales]
    bias = [v for seq in sequences for v in seq.biases]
    scale_cond = None
    if any(value != 1 for value in values):
        from comfy.conds import CONDRegular  # pyright: ignore[reportMissingImports]

        scale_cond = CONDRegular(torch.tensor([values], dtype=torch.float32))
    frames = []
    for frame in zip(*encoded, strict=True):
        first_info = frame[0][1]
        meta = first_info.copy()
        for seq, (state, info) in zip(sequences, frame, strict=True):
            if state.ndim != 3 or state.shape[1] != len(seq.biases):
                raise ValueError("[EasyUseAnima] MOSS token count changed during conditioning.")
            for key in ("start_percent", "end_percent", "clip_start_percent", "clip_end_percent"):
                if first_info.get(key) != info.get(key):
                    raise ValueError("[EasyUseAnima] MOSS blend CLIP keyframes differ.")
        if len(frame) > 1:
            for key, fill in (("attention_mask", 1), ("context_attention_bias", 0)):
                template = next((m[key] for _, m in frame if m.get(key) is not None), None)
                if template is None:
                    continue
                masks = []
                for state, info in frame:
                    mask = info.get(key)
                    if mask is None:
                        mask = template.new_full((*template.shape[:-1], state.shape[1]), fill)
                    if mask.shape[-1] != state.shape[1]:
                        raise ValueError(f"[EasyUseAnima] MOSS blend has a misaligned {key}.")
                    masks.append(mask)
                meta[key] = torch.cat(masks, dim=-1)
        if any(bias):
            extra = torch.tensor([bias], dtype=torch.float32)
            existing = meta.get("context_attention_bias")
            meta["context_attention_bias"] = extra if existing is None else existing + extra.to(existing)
        if scale_cond is not None:
            meta["model_conds"] = dict(meta.get("model_conds", {}), **{_VALUE_SCALE: scale_cond})
        combined = frame[0][0] if len(frame) == 1 else torch.cat([item[0] for item in frame], dim=1)
        frames.append([combined, meta])
    return frames


@dataclass
class MossPositiveCLIP:
    """CLIPTextEncode adapter for positive prompts, including AiO Artist Mix variants."""
    clip: Any
    options: MossEncodingConfig

    def tokenize(self, text):
        if self.options.prompt_weight:
            # Prompt Studio escapes parentheses inside prose, even for (phrase:1.2).
            # Match Comfy's unescaping and Qwen's NFC before computing character spans.
            text = unicodedata.normalize("NFC", re.sub(r"\\([()])", r"\1", text))
        choices = _alternatives(text) if self.options.prompt_weight else [(text, 0.0)]
        sequences = []
        for variant, bias in choices:
            plain, spans = _strip_weights(variant, self.options.strength) if self.options.prompt_weight else (variant, [])
            tokens = self.clip.tokenize(plain)
            rows = tokens.get("qwen35_9b", ())
            # Native MOSS NegPip extracts weights into per-token metadata before
            # Qwen runs. L32 changes only the layer axis, preserving that metadata.
            native_weights = not self.options.prompt_weight and getattr(
                getattr(self.clip, "patcher", None), "model_options", {},
            ).get("ppm_negpip") is True
            if len(rows) != 1 or not rows[0] or any(
                type(t[0]) is not int or (not native_weights and t[1] != 1) for t in rows[0]
            ):
                raise ValueError("[EasyUseAnima] MOSS encoding requires one plain Qwen3.5 9B text sequence.")
            ids = [t[0] for t in rows[0]]
            if spans:
                trim = len(plain) - len(plain.lstrip())
                spans = [(start - trim, end - trim, effect) for start, end, effect in spans]
            biases, scales = _token_effects(self.clip, ids, plain.strip(), spans, bias)
            sequences.append(_Sequence(tokens, self.options.layer if plain.strip() else "off", biases, scales))
        return sequences

    def encode_from_tokens_scheduled(self, sequences):
        encoded = [
            _encode_layers(self.clip, seq.tokens, seq.layer, len(seq.biases))
            for seq in sequences
        ]
        return _combine(sequences, encoded)


def _scale_moss_values(execute, x, timestep, context, transformer_options, **conditions):
    scale = conditions.pop(_VALUE_SCALE, None)
    if scale is None:
        return execute(x, timestep, context, transformer_options, **conditions)
    if scale.shape != context.shape[:2]:
        raise ValueError("[EasyUseAnima] MOSS value weights do not match the current conditioning.")
    # Only MOSS joint blocks contain image tokens followed by text. The text
    # embedder and reference-only calls must keep their own attention.
    first = x.shape[-2] * x.shape[-1]
    last = first + context.shape[1]
    upstream = transformer_options.get("optimized_attention_override")

    def attention(backend, q, k, v, *args, **kwargs):
        options = kwargs.get("transformer_options", {})
        if options.get("block_type") == "single" and v.shape[-2] >= last:
            scaled = v.clone()
            region = scaled[..., first:last, :]
            region.mul_(scale.to(v).view(v.shape[0], *([1] * (v.ndim - 3)), -1, 1))
            v = scaled
        if upstream is not None:
            return upstream(backend, q, k, v, *args, **kwargs)
        return backend(q, k, v, *args, **kwargs)

    local = dict(transformer_options, optimized_attention_override=attention)
    return execute(x, timestep, context, local, **conditions)


def moss_weight_model(model, options):
    if options is None or not options.prompt_weight:
        return model

    from comfy.patcher_extension import WrappersMP  # type: ignore

    # The wrapper reads per-conditioning scales. Branches can reuse the same patch.
    if model.get_wrappers(WrappersMP.DIFFUSION_MODEL, _VALUE_SCALE):
        return model
    patched = model.clone()
    patched.add_wrapper_with_key(WrappersMP.DIFFUSION_MODEL, _VALUE_SCALE, _scale_moss_values)
    return patched
