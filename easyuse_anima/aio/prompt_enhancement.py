"""Enhance selected text together for each MOSS or Krea2 caption at generation time."""

from __future__ import annotations

import json
import logging
import re
from collections import Counter

from ..common.serialization import _stable_change_key
from ..infrastructure.comfy.resources import _comfy_resource_file_revision
from ..prompt.data import _copy_prompt_data_for_update, _set_prompt_data_output

DEFAULT_INSTRUCTION = (
    "Return only the enhanced image prompt in concise English. Keep the original medium, style, names, "
    "subjects, count, colors and actions. For positive fields, add one short phrase of concrete lighting "
    "or texture detail. For regions, focus only on that subject. For negative fields, list only the "
    "exclusions. Copy weights, bracket expressions, @tags, quoted words and special tokens exactly. "
    "Do not introduce new subjects, lettering or explanations."
)

PE_DEFAULTS = dict(enabled=True, system_prompt=DEFAULT_INSTRUCTION, seed=42, max_tokens=256, temperature=0.7)


class FieldPlan:
    """Route text to captions before grouping it. Never send layout JSON to the LLM."""

    def __init__(self, family):
        self.family = family
        self.fields = []
        self.groups = {}
        self.jobs = []
        self.slots = []

    def field(self, text, enabled, pane, field_id, *, region=False):
        if not enabled or not text.strip():
            return text
        self.fields.append(dict(id=field_id, text=text, pane=pane, region=region))
        return len(self.fields) - 1

    def caption(self, parts, pane, index=0):
        selected = tuple(p for p in parts if isinstance(p, int))
        if not selected:
            return "\n".join(parts)

        # One shared field still runs once. A larger group belongs to its own
        # target, which may combine shared and box-specific descriptions.
        first_index = selected[0]
        first = self.fields[first_index]
        region = bool(index) if len(selected) > 1 else first["region"]
        key = (selected, region)
        if key not in self.groups:
            job = first
            if len(selected) > 1:
                job = dict(first, region=region, field_ids=[self.fields[p]["id"] for p in selected],
                           text="\n".join(self.fields[p]["text"] for p in selected))
            self.groups[key] = len(self.jobs)
            self.jobs.append(job)
        self.slots.append(dict(
            pane=pane, index=index, job=self.groups[key],
            offset=parts.index(first_index), fixed=[p for p in parts if isinstance(p, str)],
        ))
        return "\n".join(self.fields[p]["text"] if isinstance(p, int) else p for p in parts)

    def attach(self, data, positive_layout=False, negative_layout=False):
        if self.jobs:
            data["pe_request"] = dict(
                family=self.family, jobs=self.jobs, slots=self.slots,
                layout=dict(positive=positive_layout, negative=negative_layout),
            )


_PROTECTED = re.compile(
    r'\([^()]+:[+-]?(?:\d+(?:\.\d*)?|\.\d+)\)|\[[^\[\]]*\|[^\[\]]*\]'
    r'|<[^<>\n]+>|__[^_\n]+(?:_[^_\n]+)*__|@[^,\s]+|"[^"\n]+"'
)


def _generate(clip, family, settings, job):
    try:
        from comfy_extras.nodes_textgen import (  # pyright: ignore[reportMissingImports]
            TextGenerateV2,
        )
    except ImportError as exc:
        raise RuntimeError("[EasyUseAnima] Prompt enhancement needs ComfyUI Generate Text (TextGenerateV2).") from exc

    role = "region" if job["region"] else "scene"
    prompt = f'{job["pane"]} {role} field:\n{job["text"]}'
    if job.get("field_ids"):
        combine = ("Combine these descriptions into one coherent sentence."
                   if job["pane"] == "positive" else "Combine these exclusions into one list.")
        prompt = f'{job["pane"]} {role} fields. {combine}\n{job["text"]}'
    if settings.get("whole_caption"):
        prompt = job["text"]
    system = settings["system_prompt"].strip() or DEFAULT_INSTRUCTION
    if family == "krea2":
        # Match the Krea2 template's single user turn, while allowing requested text.
        prompt, system = f"{system}\n\n{prompt}", ""
    temperature = settings["temperature"]
    sampling = dict(
        sampling_mode="on" if temperature > 0 else "off",
        seed=settings["seed"], temperature=temperature,
        top_k=settings.get("top_k", 64), top_p=settings.get("top_p", 0.95),
        min_p=settings.get("min_p", 0.05),
        repetition_penalty=settings.get("repetition_penalty", 1.05 if family == "krea2" else 1.0),
    )
    response = TextGenerateV2.execute(
        clip=clip, prompt=prompt, system_prompt=system, thinking=False,
        sampling_mode=sampling, max_length=settings["max_tokens"],
    )
    return response.result[0].strip()


def _rewrite_captions(source, slots, layout, records):
    """Edit only the captions we routed, never a matching phrase elsewhere."""
    document = None
    for slot in slots:
        record = records[slot["job"]]
        if record["fallback"]:
            # Preserve even interleaved unchecked lines in their original places.
            continue
        parts = slot["fixed"].copy()
        parts.insert(slot["offset"], record["result"])
        caption = "\n".join(parts)
        if not layout:
            return caption
        if document is None:
            document = json.loads(source)
        index = slot["index"]
        target = document["items"][index - 1] if index else document["summary"]
        target["caption"] = caption if index else caption.strip()
    return source if document is None else json.dumps(document, ensure_ascii=False, separators=(",", ":"))


def _field_results(generator, context, family, settings, jobs, load_resources):
    # One generation's worth of strings per AiO instance. Never retain CLIP,
    # model state, images or tensors. Image seed and postprocessing are unrelated.
    previous = getattr(generator, "_pe_cache", {})
    current = {}
    resources = None
    info = context["resource_info"]
    name = info["clip_name"]
    signature = dict(family=family, settings=settings, clip=name, device=info.get("clip_device"),
                     revision=_comfy_resource_file_revision("text_encoders", name))
    records = []
    for job in jobs:
        key = _stable_change_key(dict(signature, text=job["text"], pane=job["pane"], region=job["region"],
                                      combined=bool(job.get("field_ids"))))
        text = current.get(key) or previous.get(key)
        if not text:
            if resources is None:
                resources = load_resources(context)
            text = _generate(resources[1], family, settings, job)
        reason = ""
        if not text:
            reason = "empty_response"
        elif Counter(_PROTECTED.findall(job["text"])) != Counter(_PROTECTED.findall(text)):
            reason = "protected_syntax_changed"
        if reason:
            logging.warning("[EasyUseAnima] PE kept original field %s (%s).", job["id"], reason)
            text = job["text"]
        else:
            current[key] = text
        records.append(dict(job, result=text, fallback=reason))
    generator._pe_cache = current
    return records, resources


def enhance_prompt_data(generator, context, family, prompt_data, load_resources):
    request = prompt_data.get("pe_request")
    if not request or family not in ("moss_image", "krea2"):
        return prompt_data, None
    settings = {**PE_DEFAULTS, **prompt_data.get("pe_settings", {})}
    if not settings["enabled"]:
        return prompt_data, None
    if family != request["family"]:
        raise ValueError("[EasyUseAnima] Connect the matching Prompt Studio and AiO model for PE.")
    settings["system_prompt"] = settings["system_prompt"].strip() or DEFAULT_INSTRUCTION
    records, resources = _field_results(generator, context, family, settings, request["jobs"], load_resources)
    data = _copy_prompt_data_for_update(prompt_data)
    data.pop("pe_request")
    data.pop("pe_settings", None)
    data["prompt_enhancement"] = dict(settings=settings, fields=records)
    for pane in ("positive", "negative"):
        slots = [slot for slot in request["slots"] if slot["pane"] == pane]
        if not slots:
            continue
        key = f"{pane}_prompt"
        text = _rewrite_captions(data[key], slots, request["layout"][pane], records)
        _set_prompt_data_output(data, key, text)
        _set_prompt_data_output(data, "metadata_prompt" if pane == "positive" else "metadata_negative_prompt", text)
    return data, resources
