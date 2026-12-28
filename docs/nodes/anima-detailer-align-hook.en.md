# Anima Detailer Align Hook

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](anima-detailer-align-hook.ko.md)

To round crop sizes up to a multiple of 32, connect this node to `detailer_hook` on Impact Pack’s **DetailerForEach** and set `alignment` to `32`.

`EasyUse Anima/Detailer`

![Anima Detailer Align Hook](../images/nodes/anima-detailer-align-hook.png)

## Main Behavior

- `alignment=32` rounds crop sampling width and height upward to 32-multiples.
- This is intended for ANIMA/Spectrum workflows where 16-channel or special VAE
  paths can fail on non-32-multiple crop sizes.
- If another `detailer_hook` is connected, that hook runs first and the alignment
  adjustment is applied afterward.
- `alignment=none` keeps the original Impact Pack crop size.
