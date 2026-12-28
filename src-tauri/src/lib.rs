mod discord_rpc;
#[cfg(target_os = "windows")]
mod taskbar_controls;
#[cfg(target_os = "windows")]
mod tray_memory;
#[cfg(target_os = "windows")]
mod updater;

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Emitter, Listener, Manager, WebviewUrl, WebviewWindowBuilder};

#[cfg(desktop)]
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    WindowEvent,
};

fn ensure_default_plugins(plugins_dir: &PathBuf) {
    let adblocker = plugins_dir.join("AdBlocker-Pro.js");
    let _ = fs::write(
        &adblocker,
        r##"// @version 1.0.1
(function() {
    if (window.__dmusicDomAdblockLoaded) return;
    window.__dmusicDomAdblockLoaded = true;

    function isAdblockOn() {
        if (typeof window.__ytmIsPluginEnabled === 'function') {
            return window.__ytmIsPluginEnabled('AdBlocker-Pro.js');
        }
        try {
            const raw = window.localStorage.getItem('ytm_studio_config_cache_v1');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.enabledPlugins)) {
                    return parsed.enabledPlugins.includes('AdBlocker-Pro.js');
                }
            }
        } catch (_) {}
        return true;
    }

    const style = document.createElement('style');
    style.id = 'dmusic-adblock-style';
    style.textContent = `
        ytmusic-mealbar-promo-renderer,
        ytmusic-statement-banner-renderer,
        #player-ads,
        .ytp-ad-module,
        .ytp-ad-overlay-container {
            display: none !important;
        }
    `;
    (document.head || document.documentElement).appendChild(style);
    style.disabled = !isAdblockOn();

    window.addEventListener('ytm-plugin-toggled', () => {
        style.disabled = !isAdblockOn();
    });

    setInterval(() => {
        const enabled = isAdblockOn();
        style.disabled = !enabled;
        if (!enabled) return;
        document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button')?.click();
        document.querySelector('.ytp-ad-overlay-close-button')?.click();
        const video = document.querySelector('video');
        const adShowing = document.querySelector('.ad-showing');
        if (video && adShowing && isFinite(video.duration) && video.duration > 0) {
            video.muted = true;
            video.currentTime = video.duration;
        } else if (video && video.muted && !adShowing) {
            video.muted = false;
        }
    }, 200);
})();"##,
    );

    let played_hist = plugins_dir.join("Played-History.js");
    if !played_hist.exists() {
        let _ = fs::write(
            &played_hist,
            "// Managed by D-Music Studio Core (studio-bridge.js)
",
        );
    }

    let anti_autopause = plugins_dir.join("Anti-AutoPause.js");
    let _ = fs::write(
        &anti_autopause,
        r#"// @version 1.0.1
(function() {
    if (window.__antiAutoPauseLoaded) return;
    window.__antiAutoPauseLoaded = true;

    function isAntiAutoPauseOn() {
        if (typeof window.__ytmIsPluginEnabled === 'function') {
            return window.__ytmIsPluginEnabled('Anti-AutoPause.js');
        }
        try {
            const raw = window.localStorage.getItem('ytm_studio_config_cache_v1');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.enabledPlugins)) {
                    return parsed.enabledPlugins.includes('Anti-AutoPause.js');
                }
            }
        } catch (_) {}
        return true;
    }

    let userPaused = false;
    document.addEventListener('click', (e) => {
        const playBtn = e.target.closest('#play-pause-button, .bl-play-btn');
        if (playBtn) {
            const v = document.querySelector('video');
            if (v) userPaused = !v.paused;
        }
    }, true);
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
            const v = document.querySelector('video');
            if (v) userPaused = !v.paused;
        }
    }, true);
    setInterval(() => {
        if (!isAntiAutoPauseOn()) return;
        window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 10, clientY: 10 }));
    }, 60000);
    setInterval(() => {
        if (!isAntiAutoPauseOn()) return;
        const confirmSelectors = [
            'ytmusic-you-there-renderer yt-button-renderer button',
            'ytmusic-you-there-renderer tp-yt-paper-button',
            'yt-confirm-dialog-renderer #confirm-button button',
            'yt-confirm-dialog-renderer #confirm-button'
        ];
        for (const sel of confirmSelectors) {
            const btn = document.querySelector(sel);
            if (btn && btn.offsetParent !== null) {
                btn.click();
                userPaused = false;
            }
        }
        const video = document.querySelector('video');
        if (video && video.paused && !userPaused && !video.seeking && video.readyState >= 3 && video.currentTime > 0 && !video.ended) {
            video.play().catch(() => {});
        }
    }, 1000);
})();"#,
    );

    let album_motion = plugins_dir.join("Album-Motion-FX.js");
    if !album_motion.exists() {
        let _ = fs::write(
            &album_motion,
            "// Managed by D-Music Studio Core (studio-bridge.js)
",
        );
    }
}

fn get_app_data_dir(app: &AppHandle) -> PathBuf {
    #[cfg(target_os = "windows")]
    let dir = {
        let appdata = std::env::var("APPDATA").unwrap_or_else(|_| ".".to_string());
        PathBuf::from(appdata).join("d-music")
    };

    #[cfg(not(target_os = "windows"))]
    let dir = app
        .path()
        .app_data_dir()
        .unwrap_or_else(|_| PathBuf::from("."));

    let plugins_dir = dir.join("plugins");
    let _ = fs::create_dir_all(&plugins_dir);
    let _ = fs::create_dir_all(dir.join("themes"));
    ensure_default_plugins(&plugins_dir);
    dir
}

fn get_config_path(app: &AppHandle) -> PathBuf {
    get_app_data_dir(app).join("config.json")
}

fn get_history_path(app: &AppHandle) -> PathBuf {
    get_app_data_dir(app).join("history.json")
}

#[tauri::command]
fn get_history(app: AppHandle) -> Value {
    let path = get_history_path(&app);
    if let Ok(content) = fs::read_to_string(&path) {
        if let Ok(parsed) = serde_json::from_str::<Value>(&content) {
            if parsed.is_array() {
                return parsed;
            }
        }
    }
    json!([])
}

#[tauri::command]
fn save_history(app: AppHandle, history: Value) -> Result<(), String> {
    let data = serde_json::to_string(&history).map_err(|e| e.to_string())?;
    fs::write(get_history_path(&app), data).map_err(|e| e.to_string())
}

fn default_config() -> Value {
    json!({
        "activeTheme": "dynamic-album",
        "glassOpacity": 0.96,
        "acrylicBlur": false,
        "zoomFactor": 1.0,
        "albumMotionPreset": "flip3d",
        "layout": {
            "hideUpgrade": true,
            "hideSidebar": false,
            "hideVideo": false,
            "hideCast": false,
            "floatingPlayer": false
        },
        "enabledPlugins": [
            "AdBlocker-Pro.js",
            "Anti-AutoPause.js",
            "Album-Motion-FX.js"
        ]
    })
}

fn load_config_value(app: &AppHandle) -> Value {
    let cfg_path = get_config_path(app);
    if let Ok(content) = fs::read_to_string(&cfg_path) {
        if let Ok(parsed) = serde_json::from_str::<Value>(&content) {
            return parsed;
        }
    }
    let def = default_config();
    let _ = fs::write(&cfg_path, serde_json::to_string_pretty(&def).unwrap());
    def
}

#[derive(Serialize)]
struct StudioState {
    config: Value,
    plugins: Vec<String>,
    themes: Vec<String>,
}

#[tauri::command]
fn get_state(app: AppHandle) -> StudioState {
    let base = get_app_data_dir(&app);
    let config = load_config_value(&app);
    let mut plugins = Vec::new();
    if let Ok(entries) = fs::read_dir(base.join("plugins")) {
        for entry in entries.flatten() {
            let name = entry.file_name().to_string_lossy().to_string();
            if name.ends_with(".js") {
                plugins.push(name);
            }
        }
    }
    StudioState {
        config,
        plugins,
        themes: Vec::new(),
    }
}

#[tauri::command]
fn save_config(app: AppHandle, config: Value) -> Result<(), String> {
    let data = serde_json::to_string_pretty(&config).map_err(|e| e.to_string())?;
    fs::write(get_config_path(&app), data).map_err(|e| e.to_string())
}

#[tauri::command]
fn open_folder(app: AppHandle, folder_type: String) {
    let target = get_app_data_dir(&app).join(folder_type);
    let _ = fs::create_dir_all(&target);
    #[cfg(target_os = "windows")]
    {
        let _ = std::process::Command::new("explorer").arg(target).spawn();
    }
}

#[tauri::command]
fn set_window_glass(_window: tauri::WebviewWindow, _glass_opacity: f64) {}

#[derive(Deserialize)]
struct LrcLibItem {
    #[serde(rename = "syncedLyrics")]
    synced_lyrics: Option<String>,
    #[serde(rename = "plainLyrics")]
    plain_lyrics: Option<String>,
    duration: Option<f64>,
}

#[derive(Deserialize)]
struct LyricsOvhResp {
    lyrics: Option<String>,
}

#[derive(Serialize, Clone)]
struct LyricSource {
    id: String,
    label: String,
    lyrics: String,
    synced: bool,
}

fn has_lrc_timestamps(text: &str) -> bool {
    text.lines().any(|line| {
        let t = line.trim();
        t.starts_with('[') && t.contains(':') && t.contains(']')
    })
}

fn query_lrclib_items(url: &str) -> Vec<LrcLibItem> {
    let Ok(resp) = ureq::get(url).set("User-Agent", "D-Music/1.0.0").call() else {
        return Vec::new();
    };
    resp.into_json::<Vec<LrcLibItem>>().unwrap_or_default()
}

fn collect_lrclib_sources(
    artist: &str,
    track: &str,
    duration: Option<f64>,
) -> (Vec<LyricSource>, Option<f64>) {
    let mut items = Vec::new();

    if let Some(dur) = duration {
        if dur > 0.0 {
            let exact_url = format!(
                "https://lrclib.net/api/get?artist_name={}&track_name={}&duration={}",
                url_encode(artist),
                url_encode(track),
                dur.round() as i64
            );
            if let Ok(resp) = ureq::get(&exact_url).set("User-Agent", "D-Music/1.0.0").call() {
                if let Ok(item) = resp.into_json::<LrcLibItem>() {
                    items.push(item);
                }
            }
        }
    }

    let strict_url = format!(
        "https://lrclib.net/api/search?track_name={}&artist_name={}",
        url_encode(track),
        url_encode(artist)
    );
    items.extend(query_lrclib_items(&strict_url));

    if items.is_empty() {
        let broad_url = format!(
            "https://lrclib.net/api/search?q={}",
            url_encode(&format!("{} {}", track, artist))
        );
        items.extend(query_lrclib_items(&broad_url));
    }

    if let Some(target) = duration {
        if target > 0.0 {
            items.sort_by(|a, b| {
                let da = a.duration.map(|d| (d - target).abs()).unwrap_or(9999.0);
                let db = b.duration.map(|d| (d - target).abs()).unwrap_or(9999.0);
                da.partial_cmp(&db).unwrap_or(std::cmp::Ordering::Equal)
            });
        }
    }

    let mut sources: Vec<LyricSource> = Vec::new();
    let mut best_duration_diff: Option<f64> = None;
    let mut plain_candidate: Option<String> = None;

    for item in items {
        if let Some(synced) = item.synced_lyrics {
            let cleaned = synced.trim().to_string();
            if !cleaned.is_empty() && !sources.iter().any(|s| s.lyrics == cleaned) {
                if best_duration_diff.is_none() {
                    if let (Some(target), Some(item_dur)) = (duration, item.duration) {
                        if target > 0.0 && item_dur > 0.0 {
                            best_duration_diff = Some((item_dur - target).abs());
                        }
                    }
                }
                let idx = sources.len();
                sources.push(LyricSource {
                    id: if idx == 0 {
                        "lrclib".to_string()
                    } else {
                        format!("lrclib-{}", idx + 1)
                    },
                    label: if idx == 0 {
                        "LRCLIB".to_string()
                    } else {
                        format!("LRCLIB {}", idx + 1)
                    },
                    lyrics: cleaned,
                    synced: true,
                });
                if sources.len() >= 2 {
                    break;
                }
            }
        } else if plain_candidate.is_none() {
            if let Some(plain) = item.plain_lyrics {
                let cleaned = plain.trim().to_string();
                if !cleaned.is_empty() {
                    plain_candidate = Some(cleaned);
                }
            }
        }
    }

    if sources.is_empty() {
        if let Some(plain) = plain_candidate {
            sources.push(LyricSource {
                id: "lrclib-plain".to_string(),
                label: "LRCLIB (Text)".to_string(),
                lyrics: plain,
                synced: false,
            });
        }
    }

    (sources, best_duration_diff)
}

fn query_netease_lrc(artist: &str, track: &str) -> Option<String> {
    let queries = vec![format!("{} {}", track, artist), track.to_string()];
    for keyword in queries {
        let search_url = format!(
            "https://music.163.com/api/search/get/web?s={}&type=1&offset=0&total=true&limit=6",
            url_encode(&keyword)
        );
        if let Ok(resp) = ureq::get(&search_url)
            .set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
            .set("Referer", "https://music.163.com/")
            .call()
        {
            if let Ok(json_val) = resp.into_json::<Value>() {
                if let Some(songs) = json_val.pointer("/result/songs").and_then(|v| v.as_array()) {
                    for song in songs.iter().take(4) {
                        if let Some(song_id) = song.get("id").and_then(|v| v.as_i64()) {
                            let lrc_url = format!(
                                "https://music.163.com/api/song/lyric?id={}&lv=1&kv=1&tv=-1",
                                song_id
                            );
                            if let Ok(lrc_resp) = ureq::get(&lrc_url)
                                .set("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                                .set("Referer", "https://music.163.com/")
                                .call()
                            {
                                if let Ok(lrc_json) = lrc_resp.into_json::<Value>() {
                                    if let Some(lrc_text) =
                                        lrc_json.pointer("/lrc/lyric").and_then(|v| v.as_str())
                                    {
                                        let cleaned = lrc_text.trim();
                                        if cleaned.len() > 25 && cleaned.contains('[') {
                                            return Some(cleaned.to_string());
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    None
}

fn query_lyrics_ovh(artist: &str, track: &str) -> Option<String> {
    let url = format!(
        "https://api.lyrics.ovh/v1/{}/{}",
        url_encode_path(artist),
        url_encode_path(track)
    );
    let resp = ureq::get(&url).set("User-Agent", "D-Music/1.0.0").call().ok()?;
    let data = resp.into_json::<LyricsOvhResp>().ok()?;
    data.lyrics.filter(|s| !s.trim().is_empty())
}

fn resolve_lyrics_with_sources(
    artist: &str,
    track: &str,
    duration: Option<f64>,
) -> (Option<String>, Vec<LyricSource>) {
    println!(
        "[D-Music Lyrics] Searching: track='{}' | artist='{}' | duration={:?}",
        track, artist, duration
    );

    let (mut lrclib_sources, lrclib_dur_diff) = collect_lrclib_sources(artist, track, duration);
    let netease_source = query_netease_lrc(artist, track).map(|lrc| {
        let synced = has_lrc_timestamps(&lrc);
        LyricSource {
            id: "netease".to_string(),
            label: "NetEase".to_string(),
            lyrics: lrc,
            synced,
        }
    });

    let mut all_sources: Vec<LyricSource> = Vec::new();
    let lrclib_is_synced = lrclib_sources.first().map(|s| s.synced).unwrap_or(false);
    let lrclib_mismatch = lrclib_dur_diff.map(|diff| diff > 8.0).unwrap_or(false);

    if lrclib_mismatch && netease_source.as_ref().map(|s| s.synced).unwrap_or(false) {
        if let Some(ne) = netease_source {
            all_sources.push(ne);
        }
        all_sources.append(&mut lrclib_sources);
    } else if lrclib_is_synced {
        all_sources.append(&mut lrclib_sources);
        if let Some(ne) = netease_source {
            all_sources.push(ne);
        }
    } else {
        if let Some(ne) = netease_source {
            all_sources.push(ne);
        }
        all_sources.append(&mut lrclib_sources);
    }

    if all_sources.is_empty() {
        if let Some(ovh) =
            query_lyrics_ovh(artist, track).or_else(|| query_lyrics_ovh(track, artist))
        {
            all_sources.push(LyricSource {
                id: "lyrics-ovh".to_string(),
                label: "Lyrics.ovh".to_string(),
                lyrics: ovh,
                synced: false,
            });
        }
    }

    let primary = all_sources.first().map(|s| s.lyrics.clone());
    println!(
        "[D-Music Lyrics] Resolved {} source(s), primary={:?}",
        all_sources.len(),
        all_sources.first().map(|s| s.label.as_str())
    );
    (primary, all_sources)
}

#[tauri::command]
fn fetch_lyrics(artist: String, track: String, duration: Option<f64>) -> Option<String> {
    resolve_lyrics_with_sources(&artist, &track, duration).0
}

fn url_encode(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            b' ' => "+".to_string(),
            _ => format!("%{:02X}", b),
        })
        .collect()
}

fn url_encode_path(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            _ => format!("%{:02X}", b),
        })
        .collect()
}

#[cfg(target_os = "android")]
fn encode_base64(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((input.len() + 2) / 3 * 4);
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let triple = (b0 << 16) | (b1 << 8) | b2;

        out.push(TABLE[((triple >> 18) & 0x3F) as usize] as char);
        out.push(TABLE[((triple >> 12) & 0x3F) as usize] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((triple >> 6) & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[(triple & 0x3F) as usize] as char);
        } else {
            out.push('=');
        }
    }
    out
}

fn build_init_script(app: &AppHandle) -> String {
    #[cfg(not(target_os = "android"))]
    let bridge = include_str!("studio-bridge.js");

    #[cfg(target_os = "android")]
    let bridge = include_str!("studio-bridge-android.js");

    let cfg = load_config_value(app);
    let plugins_dir = get_app_data_dir(app).join("plugins");
    let mut combined = String::new();

    #[cfg(target_os = "android")]
    {
        let icon_b64 = encode_base64(include_bytes!("../icons/128x128.png"));
        combined.push_str(&format!(
            "window.__DMUSIC_ICON_DATA__ = \"data:image/png;base64,{}\";\n",
            icon_b64
        ));
    }

    if let Ok(cfg_json) = serde_json::to_string(&cfg) {
        combined.push_str(&format!("window.__DMUSIC_INITIAL_CFG__ = {};\n", cfg_json));
    }
    combined.push_str(bridge);
    combined.push('\n');

    let mut loaded_plugins = std::collections::HashSet::new();
    for builtin in ["AdBlocker-Pro.js", "Anti-AutoPause.js", "Played-History.js"] {
        let p_path = plugins_dir.join(builtin);
        if let Ok(code) = fs::read_to_string(&p_path) {
            loaded_plugins.insert(builtin.to_string());
            combined.push_str(&format!(
                "\nif (document.readyState === 'loading') {{ document.addEventListener('DOMContentLoaded', () => {{\n{}\n}}); }} else {{\n{}\n}}\n",
                code, code
            ));
        }
    }
    if let Some(arr) = cfg.get("enabledPlugins").and_then(|v| v.as_array()) {
        for item in arr {
            if let Some(filename) = item.as_str() {
                if loaded_plugins.contains(filename) {
                    continue;
                }
                let p_path = plugins_dir.join(filename);
                if let Ok(code) = fs::read_to_string(p_path) {
                    combined.push_str(&format!(
                        "\nif (document.readyState === 'loading') {{ document.addEventListener('DOMContentLoaded', () => {{\n{}\n}}); }} else {{\n{}\n}}\n",
                        code, code
                    ));
                }
            }
        }
    }
    combined
}

#[cfg(desktop)]
const DESKTOP_BROWSER_ARGS: &str = "--js-flags=--max-old-space-size=128 --renderer-process-limit=1 --disable-background-networking --disable-component-update --disable-domain-reliability --disable-sync --metrics-recording-only --no-first-run";

#[tauri::command]
async fn open_auth_popup(
    app: AppHandle,
    theme: Option<String>,
    url: Option<String>,
) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(existing) = app.get_webview_window("auth") {
            let _ = existing.show();
            let _ = existing.unminimize();
            let _ = existing.set_focus();
            return Ok(());
        }

        let target = url
            .filter(|u| {
                u.starts_with("https://accounts.google.com/")
                    || u.starts_with("https://accounts.youtube.com/")
            })
            .unwrap_or_else(|| {
                "https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&passive=true&continue=https%3A%2F%2Fmusic.youtube.com%2F%3F__dmusic_auth_done%3D1&hl=en"
                    .to_string()
            });

        let parsed_url = target
            .parse()
            .map_err(|e| format!("Invalid auth URL: {}", e))?;

        let win_theme = if theme.as_deref() == Some("light") {
            tauri::Theme::Light
        } else {
            tauri::Theme::Dark
        };

        let popup_w = 480.0;
        let popup_h = 680.0;

        let handled = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
        let app_for_nav = app.clone();

        let mut builder = WebviewWindowBuilder::new(&app, "auth", WebviewUrl::External(parsed_url))
            .title("Sign in — D-Music")
            .inner_size(popup_w, popup_h)
            .min_inner_size(400.0, 560.0)
            .resizable(true)
            .decorations(true)
            .theme(Some(win_theme))
            .additional_browser_args(DESKTOP_BROWSER_ARGS)
            .on_navigation(move |nav_url| {
                let host = nav_url.host_str().unwrap_or("");
                let path = nav_url.path();
                let query = nav_url.query().unwrap_or("");

                let is_auth_done = host == "music.youtube.com"
                    && (query.contains("__dmusic_auth_done=1")
                        || (!path.starts_with("/signin")
                            && !path.starts_with("/accounts")
                            && !query.contains("action=handle_signin")
                            && !query.contains("ServiceLogin")));

                if is_auth_done {
                    if !handled.swap(true, std::sync::atomic::Ordering::SeqCst) {
                        let h = app_for_nav.clone();
                        std::thread::spawn(move || {
                            std::thread::sleep(std::time::Duration::from_millis(350));
                            if let Some(auth_w) = h.get_webview_window("auth") {
                                let _ = auth_w.destroy();
                            }
                            if let Some(main_w) = h.get_webview_window("main") {
                                let _ = main_w.eval(
                                    "window.__dmusicOnAuthSuccess && window.__dmusicOnAuthSuccess();",
                                );
                                let _ = main_w.set_focus();
                            }
                        });
                    }
                    return false;
                }
                true
            });

        if let Some(main_w) = app.get_webview_window("main") {
            if let (Ok(pos), Ok(size), Ok(scale)) = (
                main_w.outer_position(),
                main_w.outer_size(),
                main_w.scale_factor(),
            ) {
                let x = pos.x as f64 / scale + (size.width as f64 / scale - popup_w) / 2.0;
                let y = pos.y as f64 / scale + (size.height as f64 / scale - popup_h) / 2.0;
                builder = builder.position(x, y);
            } else {
                builder = builder.center();
            }
        } else {
            builder = builder.center();
        }

        let auth_win = builder
            .build()
            .map_err(|e| format!("Failed to open auth popup: {}", e))?;
        let _ = auth_win.set_focus();
    }

    #[cfg(not(desktop))]
    {
        let _ = (app, theme, url);
    }

    Ok(())
}

#[tauri::command]
async fn focus_auth_popup(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(auth_w) = app.get_webview_window("auth") {
            let _ = auth_w.show();
            let _ = auth_w.unminimize();
            let _ = auth_w.set_focus();
        }
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
    }
    Ok(())
}

#[tauri::command]
async fn close_auth_popup(app: AppHandle) -> Result<(), String> {
    #[cfg(desktop)]
    {
        if let Some(auth_w) = app.get_webview_window("auth") {
            let _ = auth_w.destroy();
        }
        if let Some(main_w) = app.get_webview_window("main") {
            let _ = main_w.eval("window.__dmusicOnAuthClosed && window.__dmusicOnAuthClosed();");
            let _ = main_w.set_focus();
        }
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
    }
    Ok(())
}


fn get_local_playlists_path(app: &AppHandle) -> PathBuf {
    get_app_data_dir(app).join("local_playlists.json")
}

#[tauri::command]
fn get_local_playlists(app: AppHandle) -> Result<String, String> {
    let path = get_local_playlists_path(&app);
    if !path.exists() {
        return Ok(r#"{"version":1,"playlists":[]}"#.to_string());
    }
    fs::read_to_string(&path).map_err(|e| format!("Failed to read local playlists: {}", e))
}

#[tauri::command]
fn save_local_playlists(app: AppHandle, data: String) -> Result<(), String> {
    serde_json::from_str::<Value>(&data)
        .map_err(|e| format!("Invalid local playlists JSON: {}", e))?;
    let base = get_app_data_dir(&app);
    fs::create_dir_all(&base)
        .map_err(|e| format!("Failed to create app data dir: {}", e))?;
    let path = base.join("local_playlists.json");
    let tmp = base.join("local_playlists.json.tmp");
    fs::write(&tmp, data.as_bytes())
        .map_err(|e| format!("Failed to write temp playlists: {}", e))?;
    fs::rename(&tmp, &path)
        .map_err(|e| format!("Failed to save local playlists: {}", e))?;
    Ok(())
}
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .manage(discord_rpc::DiscordRpcState::default());

    #[cfg(desktop)]
    let builder = builder.plugin(tauri_plugin_updater::Builder::new().build());

    #[cfg(target_os = "windows")]
    let builder = builder.invoke_handler(tauri::generate_handler![
        taskbar_controls::ytm_force_exit,
        taskbar_controls::ytm_set_thumb_playing,
        tray_memory::ytm_set_tray_memory,
        updater::ytm_check_update,
        updater::ytm_install_update,
        get_state,
        open_auth_popup,
        focus_auth_popup,
        close_auth_popup,
        save_config,
        get_history,
        save_history,
        get_local_playlists,
        save_local_playlists,
        open_folder,
        set_window_glass,
        fetch_lyrics,
            discord_rpc::ytm_discord_rpc_update,
            discord_rpc::ytm_discord_rpc_clear
        ]);

    #[cfg(not(target_os = "windows"))]
    let builder = builder.invoke_handler(tauri::generate_handler![
        get_state,
        open_auth_popup,
        focus_auth_popup,
        close_auth_popup,
        save_config,
        get_history,
        save_history,
        get_local_playlists,
        save_local_playlists,
        open_folder,
        set_window_glass,
        fetch_lyrics
    ]);

    let builder = builder.setup(move |app| {
        let init_script = build_init_script(app.handle());

        let win_builder = WebviewWindowBuilder::new(
            app,
            "main",
            WebviewUrl::External("https://music.youtube.com".parse().unwrap()),
        )
        .initialization_script(&init_script);

        #[cfg(desktop)]
        let app_handle_nav = app.handle().clone();

        #[cfg(desktop)]
        let win_builder = win_builder
            .title("D-Music")
            .inner_size(1280.0, 800.0)
            .decorations(false)
            .transparent(false)
            .additional_browser_args(DESKTOP_BROWSER_ARGS)
            .on_navigation(move |nav_url| {
                let host = nav_url.host_str().unwrap_or("");
                let full_lower = nav_url.as_str().to_ascii_lowercase();
                let is_google_auth =
                    host == "accounts.google.com" || host == "accounts.youtube.com";
                let is_ignored = full_lower.contains("logout")
                    || full_lower.contains("signout")
                    || full_lower.contains("servicelogout")
                    || full_lower.contains("rotatecookies")
                    || full_lower.contains("checkcookie")
                    || full_lower.contains("listaccounts");

                if is_google_auth && !is_ignored {
                    let target_url = nav_url.to_string();
                    let h = app_handle_nav.clone();
                    std::thread::spawn(move || {
                        let saved_theme = load_config_value(&h)
                            .pointer("/layout/theme")
                            .and_then(|v| v.as_str())
                            .map(|s| s.to_string());
                        if let Some(main_w) = h.get_webview_window("main") {
                            let _ = main_w.eval(
                                "window.__dmusicShowAuthBackdrop && window.__dmusicShowAuthBackdrop();",
                            );
                        }
                        tauri::async_runtime::block_on(async move {
                            if let Err(e) =
                                open_auth_popup(h.clone(), saved_theme, Some(target_url)).await
                            {
                                eprintln!("[D-Music Auth Popup Error] {}", e);
                                let err_js = format!(
                                    "window.__dmusicOnAuthError && window.__dmusicOnAuthError({});",
                                    serde_json::to_string(&e)
                                        .unwrap_or_else(|_| "\"Unknown error\"".to_string())
                                );
                                if let Some(main_w) = h.get_webview_window("main") {
                                    let _ = main_w.eval(&err_js);
                                }
                            }
                        });
                    });
                    return false;
                }
                true
            });

        let win = win_builder.build()?;

        let app_handle = app.handle().clone();
        win.listen("ytm-req-lyrics", move |event| {
            if let Ok(payload) = serde_json::from_str::<Value>(event.payload()) {
                let req_id = payload
                    .get("reqId")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let artist = payload
                    .get("artist")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let track = payload
                    .get("track")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                let duration = payload
                    .get("duration")
                    .and_then(|v| v.as_f64())
                    .filter(|d| *d > 0.0);
                let h = app_handle.clone();
                std::thread::spawn(move || {
                    let (lyrics, sources) =
                        resolve_lyrics_with_sources(&artist, &track, duration);
                    let _ = h.emit(
                        "ytm-res-lyrics",
                        json!({
                            "reqId": req_id,
                            "lyrics": lyrics,
                            "sources": sources
                        }),
                    );
                });
            }
        });

        #[cfg(desktop)]
        {
            /* DMUSIC_TRAY_V1 */
            let show_i = MenuItem::with_id(app, "show", "Show / Hide D-Music", true, None::<&str>)?;
            let play_i = MenuItem::with_id(app, "play_pause", "Play / Pause", true, None::<&str>)?;
            let prev_i = MenuItem::with_id(app, "prev", "Previous Track", true, None::<&str>)?;
            let next_i = MenuItem::with_id(app, "next", "Next Track", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit D-Music", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &play_i, &prev_i, &next_i, &quit_i])?;

            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("D-Music")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    if event.id.as_ref() == "quit" {
                        app.exit(0);
                        return;
                    }
                    if let Some(w) = app.get_webview_window("main") {
                        match event.id.as_ref() {
                            "show" => {
                                let visible = w.is_visible().unwrap_or(false);
                                let minimized = w.is_minimized().unwrap_or(false);
                                if visible && !minimized {
                                    let _ = w.eval("window.__dmusicSetTrayMode && window.__dmusicSetTrayMode(true);");
                                    let _ = w.hide();
                                    #[cfg(target_os = "windows")]
                                    tray_memory::set_tray_memory_mode(app, true, None);
                                } else {
                                    #[cfg(target_os = "windows")]
                                    tray_memory::set_tray_memory_mode(app, false, None);
                                    let _ = w.unminimize();
                                    let _ = w.show();
                                    let _ = w.set_focus();
                                    let _ = w.eval("window.__dmusicSetTrayMode && window.__dmusicSetTrayMode(false);");
                                }
                            }
                            "play_pause" => {
                                #[cfg(target_os = "windows")]
                                tray_memory::prepare_for_media_action(app);
                                let _ = w.eval("(function(){var b=document.querySelector('ytmusic-player-bar #play-pause-button, ytmusic-player-bar .play-pause-button');if(b)b.click();})();");
                            }
                            "prev" => {
                                #[cfg(target_os = "windows")]
                                tray_memory::prepare_for_media_action(app);
                                let _ = w.eval("(function(){var b=document.querySelector('ytmusic-player-bar .previous-button');if(b)b.click();})();");
                            }
                            "next" => {
                                #[cfg(target_os = "windows")]
                                tray_memory::prepare_for_media_action(app);
                                let _ = w.eval("(function(){var b=document.querySelector('ytmusic-player-bar .next-button');if(b)b.click();})();");
                            }
                            _ => {}
                        }
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Some(w) = tray.app_handle().get_webview_window("main") {
                            #[cfg(target_os = "windows")]
                            tray_memory::set_tray_memory_mode(tray.app_handle(), false, None);
                            let _ = w.unminimize();
                            let _ = w.show();
                            let _ = w.set_focus();
                            let _ = w.eval("window.__dmusicSetTrayMode && window.__dmusicSetTrayMode(false);");
                        }
                    }
                })
                .build(app)?;
        }

        #[cfg(target_os = "windows")]
        taskbar_controls::init(app);

        Ok(())
    });

    #[cfg(desktop)]
    let builder = builder.on_window_event(|window, event| {
        if let WindowEvent::Focused(true) = event {
            if window.label() == "main" {
                #[cfg(target_os = "windows")]
                tray_memory::handle_window_focused(window.app_handle());
            }
        }
        if let WindowEvent::CloseRequested { .. } = event {
            if window.label() == "main" {
                std::process::exit(0);
            } else if window.label() == "auth" {
                if let Some(main_w) = window.app_handle().get_webview_window("main") {
                    let _ = main_w.eval(
                        "window.__dmusicOnAuthClosed && window.__dmusicOnAuthClosed();",
                    );
                }
            }
        }
    });

    builder
        .run(tauri::generate_context!())
        .expect("error while running D-Music");
}