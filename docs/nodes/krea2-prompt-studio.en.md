# Krea2 Prompt Studio

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](krea2-prompt-studio.ko.md)

To change the time of day, change **Scene**. You can reuse the descriptions in **Miku and the bouquet** and **Art style**.

[Example JSON](../example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) · [Choose Krea2 files](anima-aio-generator.en.md#krea2)

![The train example with PE checked only for Scene](../assets/images/guide/krea-en.jpg)

## Change the time of day

1. Open the example, clear PE for **Scene** and replace its text with `Golden sunset light fills a subway car draped in wisteria.`
2. Leave the other two fields alone and run the workflow. To try another look, edit **Art style** next.
3. Add a field with **+ Prompt** and move it with the arrows. Studio joins the enabled captions from top to bottom, one per line. The field names stay in the editor.

## Wire it yourself

Find **Krea2 Prompt Studio** under `EasyUse Anima/Prompt`. Connect the first output, `EASYUSE_ANIMA_PROMPT_DATA`, to **Easy Use Anima Input**. Set `clip_type` to `krea2` and connect Input to **AiO Generator (Krea2)**.

AiO combines the **PE** selections into one sentence at the first checked position. Select the scene and character together and leave the style unchecked to keep its wording. Negatives are handled separately. Connect [Prompt Enhancer Settings (PE)](prompt-enhancer.en.md) between Studio and Input and right-click its title to choose an editable sample.
