# Anima NAIA Random Prompt

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](anima-naia-random-prompt.ko.md)

[Set up NAIA](../../README.en.md#naia-connection-setup) to fetch the positive prompt, negative prompt and image size together. Turn on `freeze_naia_output` to reuse a result.

`NAIA Bridge/API`

Outputs `prompt` · `negative_prompt` · `width` · `height`

You can also install `comfyui-naia-bridge` alongside this pack.

## Main Behavior

- `use_naia_bridge=false` bypasses NAIA and returns the input values as-is.
- `freeze_naia_output=true` reuses cached output when it is valid.
- `show_preview=false` hides the large read-only preview widget.
- The endpoint and Prompt Engineering values come from the global EasyUse Anima
  Settings. `Use Desktop Prompt Engineering` controls whether those global
  overrides are sent to NAIA.
- Saved-image workflows record cached output values with `freeze_naia_output=true`
  so reloaded workflows reproduce the same output.

## Notes

The `remove_*` preprocessing options are advanced inputs. The NAIA service must
expose the `POST /api/comfyui/random` endpoint.

The node still declares the legacy `use_naia_settings`, `pre_prompt`,
`post_prompt`, `auto_hide`, preprocessing, `host`, and `port` input names so
existing workflows keep the same schema. The front-end hides these compatibility
values and the backend does not use their stored values. Configure the endpoint,
Prompt Engineering, and remote API preference in the global EasyUse Anima
Settings. Remote hosts also require the operator's startup allowlist; custom
local ports require approval as well. See [NAIA connection policy](../naia-network-policy.md).
