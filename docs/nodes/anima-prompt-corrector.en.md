# Anima Prompt Corrector

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](anima-prompt-corrector.ko.md)

Enter comma-separated tags and choose `model`. Use **Anima Prompt Corrector Simple** for the sorted text alone, or read the standard node’s `report` output to see what changed.

`EasyUse Anima/Prompt`

Outputs `corrected_prompt` · `report`

Existing workflows default to `Anima`.

## Model profiles

| Model | Tag order used by the corrector |
| --- | --- |
| Anima | Quality → metadata → year → rating → count → character → series → @artist → general |
| [MOSS-Image (tags)](https://github.com/OpenMOSS/MOSS-Image/blob/main/USERGUIDE.md) | Quality → score → metadata → year → character → series → @artist → general (including counts) |
| [NoobAI-XL 1.0](https://huggingface.co/Laxhar/noobai-XL-1.0) | Recommended prefix (quality → year → metadata → rating) → count → character → series → artist → general |
| [Animagine XL 4.0](https://huggingface.co/cagliostrolab/animagine-xl-4.0) | Count → character → series → rating → general → quality → metadata |
| [Kohaku XL Epsilon](https://huggingface.co/KBlueLeaf/Kohaku-XL-Epsilon) | Count → character → series → artist → general → quality → year → metadata → rating |

The profiles follow the linked usage examples. They only arrange supplied tags.
Unclassified tags keep their order alongside general tags. The three XL profiles
remove the `@` marker from recognized artists. The selector affects correction
only. Use [MOSS Prompt Studio](moss-prompt-studio.en.md) for captions and layouts.

![Anima Prompt Corrector](../images/nodes/anima-prompt-corrector.png)

## Simple Version

`Anima Prompt Corrector Simple` is the compact variant for regular multiline
string workflows.

![Anima Prompt Corrector Simple](../images/nodes/anima-prompt-corrector-simple.png)

Input:

- `prompt`
- `model` (optional)

Output:

- `prompt`

It uses the same correction rules as `Anima Prompt Corrector`, but it does not
expose `artist_overrides`, `artist_exclusions`, or the JSON `report`. Use the
Simple version when only the corrected prompt string needs to be passed onward;
use the full corrector when unknown or duplicate tag reporting is needed.

## Main Inputs

- `prompt`: source prompt to normalize.
- `artist_overrides`: manual comma- or newline-separated artist triggers.
- `artist_exclusions`: tags that must not be treated as artists.

## Prompt Handling

- Unescaped parentheses are treated as prompt weighting syntax and preserved.
- Literal parentheses in tag names should be escaped as `\(` and `\)`.
- Commas inside weighted parentheses are not split as top-level separators.
- Natural-language text keeps its original casing.
- Count tags such as `1girl` immediately after a natural-language sentence are
  split out and reordered normally.
