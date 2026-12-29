[CmdletBinding()]
param(
    [string]$TypeScriptVersion = "6.0.3"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$originalLocation = (Get-Location).Path

try {
    Set-Location -LiteralPath $repoRoot
    Get-Command node -ErrorAction Stop | Out-Null
    Get-Command npx -ErrorAction Stop | Out-Null

    $jsFiles = @(
        Get-ChildItem -File -Recurse -Path "web\js" -Filter "*.js" |
            Sort-Object FullName
    )
    if ($jsFiles.Count -eq 0) {
        throw "No frontend JavaScript files were found under web\js."
    }

    foreach ($file in $jsFiles) {
        & node --check $file.FullName
        if ($LASTEXITCODE -ne 0) {
            throw "JavaScript syntax check failed: $($file.FullName)"
        }
    }

    & node "tests\frontend_snapref_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "SnapRef controls smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_image_output_migration_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Image output workflow migration smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_highlight_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend highlight core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_highlight_overlay_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend highlight overlay core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_scroll_refresh_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Prompt Studio scroll refresh smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_anima_inpaint_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Anima inpaint mask editor smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_profile_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO profile core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_profile_api_client_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO profile API client smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_profile_dialogs_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO nested profile dialogs smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_profile_settings_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO profile settings runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_generator_panel_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO generator panel runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_executed_seed_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO generator queue runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_extension_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO extension runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_stage_settings_dialogs_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO stage settings dialogs smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_detailer_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Detailer settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_sampler_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Sampler settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_save_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Save settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_torch_compile_recommendation_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Torch Compile recommendation smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_advanced_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Advanced settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_dependency_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO dependency core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_preview_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO preview core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_native_preview_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO native preview runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_jpeg_workflow_import_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO JPEG workflow import smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_model_profiles_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO model profiles smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_settings_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO settings core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_dom_controls_core_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO DOM controls core smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_dialog_primitives_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO dialog primitives smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_input_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Input Settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_postprocess_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Postprocess Settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_aio_preview_settings_dialog_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend AiO Preview Settings dialog smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_regional_pure_data_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Regional pure data smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_regional_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Regional runtime lifecycle smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_host_hook_registry_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend host hook registry smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_queue_ui_transaction_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend queue UI transaction contract smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_executed_event_context_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend executed event context contract smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_advanced_values_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio Advanced executed values smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_execution_projection_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio execution projection contract smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_linked_projection_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio linked execution projection smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_naia_projection_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio NAIA canonical projection smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_wildcard_transaction_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio wildcard transaction smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_wildcard_view_sync_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio narrow Wildcard view-sync smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_classic_values_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio Classic/Extend executed values smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_pe_samples_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend PE instruction samples smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_resolution_orientation_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio resolution orientation smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_paste_autosize_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio paste autosize smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_prompt_studio_highlight_revision_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend Prompt Studio highlight revision smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_wildcard_values_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend standalone Wildcard populated-text smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_api_client_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset API client smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_profile_data_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset profile data smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_lora_state_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset state smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_preview_lifecycle_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset preview lifecycle smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_menu_lifecycle_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset menu lifecycle smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_canvas_widgets_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset canvas widgets smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_node_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset node runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_profile_mutations_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset profile mutation and save-sync smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_lora_preset_entry_lifecycle_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend LoRA preset entry lifecycle smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_autocomplete_data_adapter_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend autocomplete data adapter smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_autocomplete_input_controller_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend autocomplete input controller smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_autocomplete_input_binding_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend autocomplete input binding smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_autocomplete_entry_lifecycle_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend autocomplete entry lifecycle smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_autocomplete_popup_geometry_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend autocomplete popup geometry smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_autocomplete_text_model_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend autocomplete text model smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_long_text_editor_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings long-text editor smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_resolution_editors_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings resolution editors smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_wildcard_path_editor_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings wildcard path editor smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_color_editor_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings color editor smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_runtime_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings runtime smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_definitions_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings definitions smoke failed with exit code $LASTEXITCODE."
    }

    & node "tests\frontend_settings_definition_data_smoke.mjs"
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend settings definition data smoke failed with exit code $LASTEXITCODE."
    }

    & npx --yes --package "typescript@$TypeScriptVersion" -- tsc -p jsconfig.json
    if ($LASTEXITCODE -ne 0) {
        throw "TypeScript check failed with exit code $LASTEXITCODE."
    }

    Write-Host "Frontend checks passed: $($jsFiles.Count) JavaScript files, TypeScript $TypeScriptVersion."
}
finally {
    Set-Location -LiteralPath $originalLocation
}
