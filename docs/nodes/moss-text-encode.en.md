# MOSS L32 and phrase weights

[Find a node](README.en.md) · [MOSS Prompt Studio](moss-prompt-studio.en.md) · [한국어](moss-text-encode.ko.md)

**With a regular KSampler, replace just the positive CLIP Text Encode node.** Find both choices under `EasyUse Anima/Prompt`. Load Qwen3.5 9B with CLIP type `moss_image`. No extra L32 weights or extensions are required.

| Goal | Node | Layer |
| --- | --- | --- |
| L32 only | Easy Use MOSS L32 Text Encode | Default `L32 + α = 1.23` |
| Emphasize or soften phrases | Easy Use MOSS Prompt Weight + L32 | Default `Off` |
| Phrase weights and L32 together | Easy Use MOSS Prompt Weight + L32 | `L32` or `L32 + α = 1.23` |

**Already using AiO?** Keep the existing connections. In [AiO Generator (MOSS)](anima-aio-generator.en.md#moss), open **⋯ → Advanced Options → Conditioning**. Enable MossYume L32 and phrase weights independently. You can skip the standalone nodes.

## L32 only

```mermaid
flowchart LR
  M["MOSS MODEL"] -->|model| K["KSampler"]
  C["CLIP"] --> L["Easy Use MOSS L32 Text Encode"]
  L -->|positive| K
  C --> N["CLIP Text Encode · negative"]
  N -->|negative| K
```

Type your positive prompt in the L32 node. `L32` normalizes the last block's output and can look very close to native encoding. `L32 + α = 1.23` scales only the change made by that block. Compare against `Off` with the same seed.

## Phrase weights

```mermaid
flowchart LR
  M["MOSS MODEL"] --> W["Easy Use MOSS Prompt Weight + L32"]
  C["CLIP"] --> W
  W -->|model| K["KSampler"]
  W -->|positive| K
  C --> N["CLIP Text Encode · negative"]
  N -->|negative| K
```

**Connect both outputs.** Weights below 1, including negative weights, need the MODEL from this node during sampling. If you use LoRAs, feed in the MODEL and CLIP after applying them. Keep your latent and VAE connections.

`A woman carrying a (pink bouquet:1.3) in light (fog:0.5)`

Start at strength 1. This example emphasizes the pink bouquet and softens the fog. Setting the layer to `Off` keeps phrase weighting active. Strength 0 still strips the weight syntax and processes blends such as `[rain|snow]`.

## Using Studio text

Connect `positive_prompt` (STRING) from [MOSS Prompt Studio](moss-prompt-studio.en.md) to the chosen node's `text` input. Send `negative_prompt` to the existing negative CLIP Text Encode. For boxes, match the latent dimensions to Studio. These strings are available before PE. For per-field PE, use **Studio → Prompt Enhancer Settings → Input → AiO**.
