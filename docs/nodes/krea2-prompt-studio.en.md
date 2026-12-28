# Krea2 Prompt Studio

[Find a node](README.en.md) · [First image](../../README.en.md) · [한국어](krea2-prompt-studio.ko.md)

To put the robot somewhere else, change **Scene**. You can reuse the descriptions in **Robot and umbrella** and **Art style**.

[Example JSON](../example_workflows/EasyUse_Anima_Krea2_PE_release_en.json) · [Choose Krea2 files](anima-aio-generator.en.md#krea2)

![The platform example with PE checked only for Scene](../assets/images/guide/krea-en.jpg)

## Change the location

1. Open the example and replace **Scene** with `A quiet seaside bus stop after the rain.`
2. Leave the other two fields alone and run the workflow. To try another look, edit **Art style** next.
3. Add a field with **+ Prompt** and move it with the arrows. Studio joins the enabled captions from top to bottom, one per line. The field names stay in the editor.

## Wire it yourself

Find **Krea2 Prompt Studio** under `EasyUse Anima/Prompt`. Connect the first output, `EASYUSE_ANIMA_PROMPT_DATA`, to **Easy Use Anima Input**. Set `clip_type` to `krea2` and connect Input to **AiO Generator (Krea2)**.

AiO rewrites checked **PE** fields just before generation. The Studio text outputs keep your original words. To write your own instruction, connect [Prompt Enhancer Settings (PE)](prompt-enhancer.en.md) between Studio and Input as in the example.
