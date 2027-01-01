# Anima Prompt Studio Regional

[Find a node](README.en.md) · [한국어](anima-regional.ko.md) · [Edit regions example](../example_workflows/EasyUse_Anima_Regional_Studio_release_en.json) · [Legacy mask example](../example_workflows/EasyUse_Anima_regional_prompt_release_ko.json)

To give two people different hair colors, open **Edit regions → Left / right**. Enter `2girls, outdoors` in the shared General field under **All prompts**, `red hair` on the left and `blue hair` on the right. Click **Apply**. Regional conditioning guides placement. Results depend on the model and seed.

## Wiring

| Goal | Nodes and connections |
| --- | --- |
| Anima AiO | Three nodes. Connect **Regional** `prompt_data` to **Easy Use Anima Input** `EASYUSE_ANIMA_PROMPT_DATA`, then connect Input to **AiO Generator (Anima)**. Only the first pass receives regional conditioning. Highres and later stages use the scene conditioning. |
| Standard KSampler | Two dedicated nodes. Connect **Regional** `regional_prompt_data` and CLIP to **Anima Regional Conditioning**. Send positive and negative to KSampler. Send Regional width and height to Empty Latent Image, then connect the latent and model to KSampler. |
| KSampler with Artist Mix | Two dedicated nodes. Connect **Regional** `prompt_data`, MODEL and CLIP to **Anima Prompt Data Conditioning**. Send model, positive, negative and latent_image to KSampler. |
| Inpaint mask | Add one **Anima Regional Map** and connect `regional_prompt_data`. Enter a card number in `mask_id` for its visible pixels, or 0 for all visible layers. Connect `mask` to [Inpaint](easy-use-anima-inpaint.en.md) at the same resolution. Clear any strokes in the inpaint node before connecting an external mask. |
| Layout control | Add **Regional Map**, **ModelPatchLoader** and one [LLLite node](easy-use-anima-control.en.md). Send Map `image` and loader `MODEL_PATCH` to `image` and `model_patch`. For AiO, send the Hook to Generator `aio_hook`. For a standard sampler, route MODEL through ControlNet to the sampler. Leave `mask` empty for three-channel regional patches. |

Regional text works without LLLite weights. The map image includes every visible layer regardless of `mask_id`. Use white for Sen-sou exp v3 and black for toyxyz 4335. Duplicate colors and colors that match the background are adjusted to keep regions distinct.

## Editing and saving

- **Selected region** shows fields linked to the selected color. Check several colored targets to share a field. To release the last region, choose another region first or explicitly select **Whole scene**.
- Use **All prompts** to edit shared fields and negatives. Anima negatives always apply to the whole scene. **Preview** shows scene and selected region text before wildcard expansion and tag correction.
- [MOSS](moss-prompt-studio.en.md) uses the same editor. Hover over a gray tool to see model limits and activation requirements.
- The node and canvas follow Prompt Studio settings for tag colors, spelling and weight underlines, comment emphasis, font, autocomplete and trained-tag tooltips. Connected STRING fields are read-only in the canvas.
- **+ Region** creates a blank layer and a field. A rectangle or ellipse replaces the base shape. Brush and eraser affect the selected layer. Use **Select / move** to drag a visible region and ↑ or ↓ to reorder. The top layer wins. Erasing reveals the layer underneath.
- **Clear paint** keeps the prompt. Removing a layer preserves fields and sockets. A field whose last target was removed stays inactive until you assign a new region or select Scene.
- **Map** view hides the selection and reference. The reference image stays in the editor until you close it. PNG export omits the reference and selection outline. The preview background affects the exported PNG. Choose the Regional Map node background separately.
- **Last run** shows the evaluated text after external inputs and wildcards. If the saved canvas is unreadable, choose **Save original JSON** for a backup, then **Restore JSON** to load a repaired configuration. **Reset masks** retains the fields.
- Existing workflows keep **Edit Masks**. **Apply** in Edit regions converts that node to layered masks. Save a copy first to retain the old mode. **Cancel** leaves the node and wiring intact. Legacy masks add regional conditions. Canvas combines scene and local text at full resolution. `set_cond_area` applies only to legacy masks.
- Shapes and strokes use relative coordinates. The limits are 64 layers, 1,000 strokes and 100,000 points in total, 8,192 pixels per side and 16 megapixels. Reduce resolution or the number of distinct prompts if conditioning masks exceed 512 MiB.
