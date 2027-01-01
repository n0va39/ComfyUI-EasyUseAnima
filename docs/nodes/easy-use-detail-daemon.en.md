# Easy Use Detail Daemon

[Find a node](README.en.md) · [AiO Generator](anima-aio-generator.en.md) · [한국어](easy-use-detail-daemon.ko.md)

Use this to separate strands of hair, bring out fabric folds or simplify a busy background.
It needs no extra weights or external nodes.

**In AiO**, open **Advanced → Model Patch / Optimization → Detail Daemon** next to the sampler.
The amount appears when you enable it. It starts off and targets only the first pass.
Open **Timing and stages** to select Highres, Detailer or Upscale (USDU) separately.

**In a standalone workflow**, connect the model before the sampler.

`Model loader MODEL → Easy Use Detail Daemon → KSampler model`

The standalone node starts at 0.10. Try 0.25 for Krea2 Turbo. To affect one pass,
use the patched model only for that sampler.

| AiO model | Initial amount | Compare with the seed fixed |
| --- | ---: | --- |
| Anima | 0.10 | Hair strands and extra lines on the face |
| MOSS | 0.10 | New ornaments or changes in their placement |
| Krea2 | 0.25 | Background outlines and object positions |

Try a positive amount for finer hair or fabric patterns, or a negative amount to simplify
a busy background. Even negative values can add ornaments. Keep the seed fixed and set
`detail_amount` to zero to see the unpatched result. Check hands and object placement
as well as texture.

Start with the default interval of 0.20 to 0.80. Within that part of the pass the patch
adjusts the noise level (σ) the model sees. A `bias` of 0.50 puts the peak in the middle.
With `cfg_scale_override` set to zero, the amount follows the sampler's CFG. An override
affects only the detail calculation. The step count and sampler CFG stay the same.
