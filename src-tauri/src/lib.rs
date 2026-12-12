#[cfg(target_os = "windows")]
mod taskbar_controls;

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
        r#"(function() {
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
    setInterval(() => {
        if (!isAdblockOn()) return;
        document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button')?.click();
        document.querySelector('.ytp-ad-overlay-close-button')?.click();
        const video = document.querySelector('video');
        const adShowing = document.querySelector('.ad-showing');
        if (video && adShowing) {
            video.muted = true;
            video.playbackRate = 16;
        } else if (video && video.playbackRate > 2) {
            video.playbackRate = 1;
            video.muted = false;
        }
    }, 300);
})();"#,
    );

    let played_hist = plugins_dir.join("Played-History.js");
    if !played_hist.exists() {
        let _ = fs::write(
            &played_hist,
            "// Managed by D-Music Studio Core (studio-bridge.js)\n",
        );
    }

    let anti_autopause = plugins_dir.join("Anti-AutoPause.js");
    if !anti_autopause.exists() {
        let _ = fs::write(
            &anti_autopause,
            r#"(function() {
    if (window.__antiAutoPauseLoaded) return;
    window.__antiAutoPauseLoaded = true;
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
        window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 10, clientY: 10 }));
    }, 60000);
    setInterval(() => {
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
        if (video && video.paused && !userPaused && video.currentTime > 0 && !video.ended) {
            video.play().catch(() => {});
        }
    }, 1000);
})();"#,
        );
    }

    let album_motion = plugins_dir.join("Album-Motion-FX.js");
    if !album_motion.exists() {
        let _ = fs::write(
            &album_motion,
            "// Managed by D-Music Studio Core (studio-bridge.js)\n",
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
}

#[derive(Deserialize)]
struct LyricsOvhResp {
    lyrics: Option<String>,
}

fn pick_best_lrc(items: Vec<LrcLibItem>) -> Option<String> {
    let mut plain_fallback: Option<String> = None;
    for item in items {
        if let Some(synced) = item.synced_lyrics {
            if !synced.trim().is_empty() {
                return Some(synced);
            }
        }
        if plain_fallback.is_none() {
            if let Some(plain) = item.plain_lyrics {
                if !plain.trim().is_empty() {
                    plain_fallback = Some(plain);
                }
            }
        }
    }
    plain_fallback
}

fn query_lrclib_search(url: &str) -> Option<String> {
    let resp = ureq::get(url).set("User-Agent", "D-Music/1.0.0").call().ok()?;
    let items = resp.into_json::<Vec<LrcLibItem>>().ok()?;
    pick_best_lrc(items)
}

fn query_lrclib_exact(artist: &str, track: &str) -> Option<String> {
    let url = format!(
        "https://lrclib.net/api/get?artist_name={}&track_name={}",
        url_encode(artist),
        url_encode(track)
    );
    let resp = ureq::get(&url).set("User-Agent", "D-Music/1.0.0").call().ok()?;
    let item = resp.into_json::<LrcLibItem>().ok()?;
    pick_best_lrc(vec![item])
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

fn resolve_lyrics_multi_source(artist: &str, track: &str) -> Option<String> {
    println!(
        "[D-Music Lyrics] Searching: track='{}' | artist='{}'",
        track, artist
    );

    if let Some(res) = query_lrclib_exact(artist, track) {
        println!("[D-Music Lyrics] Found on LRCLIB (exact)");
        return Some(res);
    }
    if let Some(res) = query_lrclib_exact(track, artist) {
        println!("[D-Music Lyrics] Found on LRCLIB (swapped)");
        return Some(res);
    }
    let strict_url = format!(
        "https://lrclib.net/api/search?track_name={}&artist_name={}",
        url_encode(track),
        url_encode(artist)
    );
    if let Some(res) = query_lrclib_search(&strict_url) {
        println!("[D-Music Lyrics] Found on LRCLIB (search)");
        return Some(res);
    }
    let broad_url = format!(
        "https://lrclib.net/api/search?q={}",
        url_encode(&format!("{} {}", track, artist))
    );
    if let Some(res) = query_lrclib_search(&broad_url) {
        println!("[D-Music Lyrics] Found on LRCLIB (broad)");
        return Some(res);
    }
    if let Some(res) = query_netease_lrc(artist, track) {
        println!("[D-Music Lyrics] Found on NetEase Cloud Music (LRC)");
        return Some(res);
    }
    if let Some(res) = query_lyrics_ovh(artist, track).or_else(|| query_lyrics_ovh(track, artist)) {
        println!("[D-Music Lyrics] Found on Lyrics.ovh");
        return Some(res);
    }

    println!("[D-Music Lyrics] Not found on any source.");
    None
}

#[tauri::command]
fn fetch_lyrics(artist: String, track: String) -> Option<String> {
    resolve_lyrics_multi_source(&artist, &track)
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

fn build_init_script(app: &AppHandle) -> String {
    let bridge = include_str!("studio-bridge.js");
    let cfg = load_config_value(app);
    let plugins_dir = get_app_data_dir(app).join("plugins");
    let mut combined = String::from(bridge);
    combined.push('\n');

    if let Some(arr) = cfg.get("enabledPlugins").and_then(|v| v.as_array()) {
        for item in arr {
            if let Some(filename) = item.as_str() {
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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    #[cfg(target_os = "windows")]
    let builder = builder.invoke_handler(tauri::generate_handler![
        taskbar_controls::ytm_force_exit,
        taskbar_controls::ytm_set_thumb_playing,
        get_state,
        save_config,
        get_history,
        save_history,
        open_folder,
        set_window_glass,
        fetch_lyrics
    ]);

    #[cfg(not(target_os = "windows"))]
    let builder = builder.invoke_handler(tauri::generate_handler![
        get_state,
        save_config,
        get_history,
        save_history,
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
        let win_builder = win_builder
            .title("D-Music")
            .inner_size(1280.0, 800.0)
            .decorations(false)
            .transparent(false)
            .additional_browser_args("--js-flags=--max-old-space-size=256 --renderer-process-limit=1 --disable-background-networking --disable-component-update --disable-domain-reliability --disable-sync --metrics-recording-only --no-first-run");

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
                let h = app_handle.clone();
                std::thread::spawn(move || {
                    let lyrics = resolve_lyrics_multi_source(&artist, &track);
                    let _ = h.emit(
                        "ytm-res-lyrics",
                        json!({
                            "reqId": req_id,
                            "lyrics": lyrics
                        }),
                    );
                });
            }
        });

        #[cfg(desktop)]
        {
            let show_i = MenuItem::with_id(app, "show", "Open D-Music", true, None::<&str>)?;
            let quit_i = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_i, &quit_i])?;

            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("D-Music")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(w) = app.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        if let Some(w) = tray.app_handle().get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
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
    let builder = builder.on_window_event(|_window, event| {
        if let WindowEvent::CloseRequested { .. } = event {
            std::process::exit(0);
        }
    });

    builder
        .run(tauri::generate_context!())
        .expect("error while running D-Music");
}