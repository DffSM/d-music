use serde::Serialize;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};
use tauri_plugin_updater::UpdaterExt;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheckResult {
    pub available: bool,
    pub current_version: String,
    pub version: Option<String>,
    pub body: Option<String>,
}

fn emit_progress(app: &AppHandle, downloaded: u64, total: u64, stage: &str) {
    if let Some(w) = app.get_webview_window("main") {
        let stage_json =
            serde_json::to_string(stage).unwrap_or_else(|_| "\"downloading\"".to_string());
        let js = format!(
            "window.__dmusicOnUpdateProgress && window.__dmusicOnUpdateProgress({}, {}, {});",
            downloaded, total, stage_json
        );
        let _ = w.eval(&js);
    }
}

#[tauri::command]
pub async fn ytm_check_update(app: AppHandle) -> Result<UpdateCheckResult, String> {
    let current_version = app.package_info().version.to_string();
    let updater = app
        .updater()
        .map_err(|e| format!("Updater init failed: {}", e))?;

    match updater.check().await {
        Ok(Some(update)) => Ok(UpdateCheckResult {
            available: true,
            current_version,
            version: Some(update.version),
            body: update.body,
        }),
        Ok(None) => Ok(UpdateCheckResult {
            available: false,
            current_version,
            version: None,
            body: None,
        }),
        Err(e) => Err(format!("Check failed: {}", e)),
    }
}

#[tauri::command]
pub async fn ytm_install_update(app: AppHandle) -> Result<(), String> {
    let updater = app
        .updater()
        .map_err(|e| format!("Updater init failed: {}", e))?;

    let update = updater
        .check()
        .await
        .map_err(|e| format!("Check failed: {}", e))?
        .ok_or_else(|| "Already on the latest version.".to_string())?;

    emit_progress(&app, 0, 0, "downloading");

    let app_chunk = app.clone();
    let app_done = app.clone();
    let mut downloaded: u64 = 0;
    let mut last_pct: i32 = -1;
    let mut last_emit = Instant::now();

    update
        .download_and_install(
            move |chunk_len, content_len| {
                downloaded = downloaded.saturating_add(chunk_len as u64);
                let total = content_len.unwrap_or(0);
                let pct = if total > 0 {
                    ((downloaded.saturating_mul(100)) / total).min(100) as i32
                } else {
                    -1
                };
                let should_emit = if pct >= 0 {
                    pct != last_pct
                        && (pct == 100 || last_emit.elapsed() >= Duration::from_millis(80))
                } else {
                    last_emit.elapsed() >= Duration::from_millis(150)
                };
                if should_emit {
                    last_pct = pct;
                    last_emit = Instant::now();
                    emit_progress(&app_chunk, downloaded, total, "downloading");
                }
            },
            move || {
                emit_progress(&app_done, 0, 0, "installing");
            },
        )
        .await
        .map_err(|e| format!("Install failed: {}", e))?;

    emit_progress(&app, 0, 0, "restarting");
    app.restart();
    #[allow(unreachable_code)]
    Ok(())
}
