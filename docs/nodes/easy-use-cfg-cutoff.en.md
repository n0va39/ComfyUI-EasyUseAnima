# Easy Use CFG Cutoff

[Find a node](README.en.md) · [한국어](easy-use-cfg-cutoff.ko.md)

Try this on Anima or MOSS to reduce negative prompt evaluations late in sampling. Fine lines, colors and lettering can change even with the same seed.

## Connect it

- **AiO** — Connect **Easy Use CFG Cutoff Hook** to `aio_hook` on the generator. It affects the first pass only. Use **Anima AiO Hook Combine** if you already have another hook.
- **Standard workflow** — Place **Easy Use CFG Cutoff** on the MODEL line before KSampler. Keep the original model connected to any later sampler that should use its usual CFG.

Pick one of the two nodes. Try **0.75** with a fixed seed, then compare with **1.00** to turn the effect off. Move closer to 1 if hands or lettering lose definition.

## What changes?

The node uses ComfyUI's [CFG Override](https://github.com/Comfy-Org/ComfyUI/blob/v0.50.0/comfy_extras/nodes_custom_sampler.py#L1146-L1184) to set CFG to 1 from `cutoff` through the end of the noise schedule. A value of 0.75 refers to the full schedule. The number of affected steps depends on your scheduler and denoise value.

ComfyUI can skip the negative prediction when its CFG 1 optimization is available. There is no work to save if you already use CFG 1, as in Krea2 Turbo. Use a sampler with standard CFG. Avoid guiders that manage separate scales, such as DualCFGGuider. Test separately from overlapping CFG overrides and corrections that need negative predictions.
