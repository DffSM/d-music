const fs = require("fs");
const path = require("path");

const srcDir = path.join(process.cwd(), "src-tauri", "src");
const mainRsPath = path.join(srcDir, "main.rs");
const libRsPath = path.join(srcDir, "lib.rs");
const discordRsPath = path.join(srcDir, "discord_rpc.rs");
const bridgePath = path.join(srcDir, "studio-bridge.js");

// 1. Bersihkan src-tauri/src/main.rs agar #![cfg_attr(...)] tetap di baris paling atas
let mainRs = fs.readFileSync(mainRsPath, "utf8");
mainRs = mainRs.replace(/^mod discord_rpc;\r?\n/, "");
fs.writeFileSync(mainRsPath, mainRs, "utf8");
console.log("[OK] 1/4 Cleaned src-tauri/src/main.rs");

// 2. Pastikan src-tauri/src/discord_rpc.rs siap (aman untuk Windows & non-Windows)
const discordRsCode = `use serde::Deserialize;
use serde_json::{json, Value};
use std::fs::{File, OpenOptions};
use std::io::{Read, Write};
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

pub struct DiscordRpcState {
    pipe: Mutex<Option<File>>,
    connected_client_id: Mutex<String>,
}

impl Default for DiscordRpcState {
    fn default() -> Self {
        Self {
            pipe: Mutex::new(None),
            connected_client_id: Mutex::new(String::new()),
        }
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DiscordRpcPayload {
    pub client_id: String,
    pub title: String,
    pub artist: String,
    pub album: String,
    pub cover_url: String,
    pub is_playing: bool,
    pub start_ms: u64,
    pub end_ms: u64,
}

fn write_frame(file: &mut File, opcode: u32, payload: &Value) -> std::io::Result<()> {
    let json_bytes = serde_json::to_vec(payload).unwrap_or_default();
    let mut header = [0u8; 8];
    header[0..4].copy_from_slice(&opcode.to_le_bytes());
    header[4..8].copy_from_slice(&(json_bytes.len() as u32).to_le_bytes());
    file.write_all(&header)?;
    file.write_all(&json_bytes)?;
    file.flush()
}

fn read_frame(file: &mut File) -> std::io::Result<()> {
    let mut header = [0u8; 8];
    file.read_exact(&mut header)?;
    let len = u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
    if len > 0 && len < 65536 {
        let mut buf = vec![0u8; len];
        file.read_exact(&mut buf)?;
    }
    Ok(())
}

#[cfg(windows)]
fn connect_discord_pipe(client_id: &str) -> Option<File> {
    for i in 0..10 {
        let pipe_path = format!(r"\\\\.\\pipe\\discord-ipc-{}", i);
        if let Ok(mut file) = OpenOptions::new().read(true).write(true).open(&pipe_path) {
            let handshake = json!({
                "v": 1,
                "client_id": client_id
            });
            if write_frame(&mut file, 0, &handshake).is_ok() && read_frame(&mut file).is_ok() {
                return Some(file);
            }
        }
    }
    None
}

#[cfg(not(windows))]
fn connect_discord_pipe(_client_id: &str) -> Option<File> {
    None
}

fn send_ipc_command(state: &DiscordRpcState, client_id: &str, cmd_payload: &Value) -> bool {
    let clean_id = client_id.trim();
    if clean_id.is_empty() {
        return false;
    }

    let mut pipe_guard = match state.pipe.lock() {
        Ok(g) => g,
        Err(_) => return false,
    };
    let mut id_guard = match state.connected_client_id.lock() {
        Ok(g) => g,
        Err(_) => return false,
    };

    if *id_guard != clean_id {
        *pipe_guard = None;
        *id_guard = clean_id.to_string();
    }

    if pipe_guard.is_none() {
        *pipe_guard = connect_discord_pipe(clean_id);
    }

    if let Some(ref mut file) = *pipe_guard {
        if write_frame(file, 1, cmd_payload).is_ok() && read_frame(file).is_ok() {
            return true;
        }
    }

    *pipe_guard = connect_discord_pipe(clean_id);
    if let Some(ref mut file) = *pipe_guard {
        if write_frame(file, 1, cmd_payload).is_ok() && read_frame(file).is_ok() {
            return true;
        }
    }

    *pipe_guard = None;
    false
}

fn now_nonce() -> String {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis().to_string())
        .unwrap_or_else(|_| "1".to_string())
}

#[tauri::command]
pub fn ytm_discord_rpc_update(
    state: tauri::State<'_, DiscordRpcState>,
    payload: DiscordRpcPayload,
) -> bool {
    let pid = std::process::id();
    let nonce = now_nonce();

    if !payload.is_playing || payload.title.trim().is_empty() {
        let clear_cmd = json!({
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": pid,
                "activity": Value::Null
            },
            "nonce": nonce
        });
        return send_ipc_command(&state, &payload.client_id, &clear_cmd);
    }

    let mut assets = json!({
        "small_image": "dmusic_logo",
        "small_text": "D-Music"
    });

    if payload.cover_url.starts_with("http") {
        assets["large_image"] = json!(payload.cover_url);
        assets["large_text"] = if payload.album.trim().is_empty() {
            json!("D-Music")
        } else {
            json!(payload.album)
        };
    } else {
        assets["large_image"] = json!("dmusic_logo");
        assets["large_text"] = json!("D-Music");
    }

    let mut activity = json!({
        "type": 2,
        "details": payload.title,
        "state": if payload.artist.trim().is_empty() { "YouTube Music" } else { payload.artist.trim() },
        "assets": assets
    });

    if payload.end_ms > payload.start_ms && payload.start_ms > 0 {
        activity["timestamps"] = json!({
            "start": payload.start_ms,
            "end": payload.end_ms
        });
    }

    let set_cmd = json!({
        "cmd": "SET_ACTIVITY",
        "args": {
            "pid": pid,
            "activity": activity
        },
        "nonce": nonce
    });

    send_ipc_command(&state, &payload.client_id, &set_cmd)
}

#[tauri::command]
pub fn ytm_discord_rpc_clear(
    state: tauri::State<'_, DiscordRpcState>,
    client_id: String,
) -> bool {
    let pid = std::process::id();
    let clear_cmd = json!({
        "cmd": "SET_ACTIVITY",
        "args": {
            "pid": pid,
            "activity": Value::Null
        },
        "nonce": now_nonce()
    });
    send_ipc_command(&state, &client_id, &clear_cmd)
}
`;
fs.writeFileSync(discordRsPath, discordRsCode, "utf8");
console.log("[OK] 2/4 Updated src-tauri/src/discord_rpc.rs");

// 3. Daftarkan mod discord_rpc, state, dan command di src-tauri/src/lib.rs
let libRs = fs.readFileSync(libRsPath, "utf8");
if (!libRs.includes("mod discord_rpc;")) {
  libRs = libRs.replace(/^((?:#!\[[^\]]+\]\s*\r?\n)*)/, "$1mod discord_rpc;\n");
}
if (!libRs.includes("DiscordRpcState")) {
  libRs = libRs.replace(
    /tauri::Builder\s*::\s*default\s*\(\s*\)/,
    "tauri::Builder::default()\n        .manage(discord_rpc::DiscordRpcState::default())",
  );
}
if (!libRs.includes("ytm_discord_rpc_update")) {
  libRs = libRs.replace(
    /(tauri::generate_handler!\s*\[)([\s\S]*?)(\])/,
    (_, open, body, close) => {
      const trimmed = body.trimEnd();
      const comma = trimmed.length > 0 && !trimmed.endsWith(",") ? "," : "";
      return (
        open +
        trimmed +
        comma +
        "\n            discord_rpc::ytm_discord_rpc_update,\n            discord_rpc::ytm_discord_rpc_clear\n        " +
        close
      );
    },
  );
}
fs.writeFileSync(libRsPath, libRs, "utf8");
console.log(
  "[OK] 3/4 Registered Discord RPC in src-tauri/src/lib.rs:",
  libRs.includes("ytm_discord_rpc_update"),
);

// 4. Pastikan plugin UI & loop sudah terpasang di studio-bridge.js
let bridge = fs.readFileSync(bridgePath, "utf8");
if (!bridge.includes("__ytmDiscordRpcPluginInstalled")) {
  const pluginCode = `
// =========================================================
// Built-in Plugin: Discord Rich Presence ("Listening to D-Music")
// =========================================================
(function initDiscordRpcPlugin() {
    if (window.__ytmDiscordRpcPluginInstalled) return;
    window.__ytmDiscordRpcPluginInstalled = true;

    const STORAGE_ENABLED_KEY = 'dmusic.plugin.discordRpc.enabled';
    const STORAGE_CLIENT_ID_KEY = 'dmusic.plugin.discordRpc.clientId';
    const DEFAULT_CLIENT_ID = '1582225507557048322';

    let rpcEnabled = localStorage.getItem(STORAGE_ENABLED_KEY) !== '0';
    let discordClientId = (localStorage.getItem(STORAGE_CLIENT_ID_KEY) || DEFAULT_CLIENT_ID).trim();
    let lastSentSig = '';
    let lastHeartbeatAt = 0;
    let lastConnected = null;

    function getInvoke() {
        const core = window.__TAURI__ && (window.__TAURI__.core || window.__TAURI__);
        return core && typeof core.invoke === 'function' ? core.invoke.bind(core) : null;
    }

    function updateStatusIndicator() {
        const el = document.getElementById('dmusic-discord-rpc-status');
        if (!el) return;
        if (!rpcEnabled) {
            el.textContent = 'Status: Disabled';
            el.style.color = 'rgba(244, 244, 245, 0.55)';
        } else if (lastConnected === true) {
            el.textContent = 'Status: Connected to Discord';
            el.style.color = '#4ade80';
        } else if (lastConnected === false) {
            el.textContent = 'Status: Waiting for Discord Desktop...';
            el.style.color = '#fbbf24';
        } else {
            el.textContent = 'Status: Ready';
            el.style.color = 'rgba(244, 244, 245, 0.65)';
        }
    }

    function extractNowPlaying() {
        const bar = document.querySelector('ytmusic-player-bar');
        const titleEl = bar && bar.querySelector('.title.ytmusic-player-bar');
        const bylineEl = bar && bar.querySelector('.byline.ytmusic-player-bar');
        const imgEl = bar && bar.querySelector('img.image');
        const video = document.querySelector('video');
        const ms = navigator.mediaSession && navigator.mediaSession.metadata;

        const title = ((titleEl && titleEl.textContent) || (ms && ms.title) || '').trim();
        let artist = (ms && ms.artist ? ms.artist : '').trim();
        let album = (ms && ms.album ? ms.album : '').trim();

        if (!artist && bylineEl) {
            const parts = bylineEl.textContent.split('•').map(function (s) { return s.trim(); }).filter(Boolean);
            if (parts[0]) artist = parts[0];
            if (parts[1] && !/^\\d{4}$/.test(parts[1])) album = parts[1];
        }

        let coverUrl = '';
        if (ms && Array.isArray(ms.artwork) && ms.artwork.length > 0) {
            coverUrl = ms.artwork[ms.artwork.length - 1].src || '';
        }
        if (!coverUrl && imgEl && imgEl.src) {
            coverUrl = imgEl.src;
        }
        if (coverUrl.includes('googleusercontent.com')) {
            coverUrl = coverUrl.replace(/=w\\d+-h\\d+[^&?]*/i, '=w544-h544-l90-rj');
        }

        const isPlaying = Boolean(video && !video.paused && !video.ended && video.readyState >= 2 && title.length > 0);
        let startMs = 0;
        let endMs = 0;
        if (isPlaying && video && Number.isFinite(video.duration) && video.duration > 0) {
            const posMs = Math.max(0, Math.floor((video.currentTime || 0) * 1000));
            const durMs = Math.floor(video.duration * 1000);
            startMs = Date.now() - posMs;
            endMs = startMs + durMs;
        }

        return { title: title, artist: artist, album: album, coverUrl: coverUrl, isPlaying: isPlaying, startMs: startMs, endMs: endMs };
    }

    function clearDiscordPresence() {
        const invoke = getInvoke();
        if (!invoke || !discordClientId) return;
        lastSentSig = 'CLEARED';
        invoke('ytm_discord_rpc_clear', { clientId: discordClientId })
            .then(function (ok) { lastConnected = Boolean(ok); updateStatusIndicator(); })
            .catch(function () { lastConnected = false; updateStatusIndicator(); });
    }

    function tickDiscordPresence(force) {
        const invoke = getInvoke();
        if (!invoke) return;

        if (!rpcEnabled || !discordClientId) {
            if (lastSentSig !== 'CLEARED') clearDiscordPresence();
            updateStatusIndicator();
            return;
        }

        const track = extractNowPlaying();
        if (!track.isPlaying || !track.title) {
            if (lastSentSig !== 'CLEARED') clearDiscordPresence();
            return;
        }

        const now = Date.now();
        const quantizedStart = Math.floor(track.startMs / 3000);
        const sig = discordClientId + '|' + track.title + '|' + track.artist + '|' + quantizedStart;

        if (!force && sig === lastSentSig && now - lastHeartbeatAt < 15000) {
            return;
        }

        lastSentSig = sig;
        lastHeartbeatAt = now;

        invoke('ytm_discord_rpc_update', {
            payload: {
                clientId: discordClientId,
                title: track.title,
                artist: track.artist,
                album: track.album,
                coverUrl: track.coverUrl,
                isPlaying: true,
                startMs: track.startMs,
                endMs: track.endMs
            }
        })
            .then(function (ok) { lastConnected = Boolean(ok); updateStatusIndicator(); })
            .catch(function () { lastConnected = false; updateStatusIndicator(); });
    }

    function bindVideoListeners() {
        const video = document.querySelector('video');
        if (!video || video.__dmusicRpcBound) return;
        video.__dmusicRpcBound = true;
        ['play', 'pause', 'seeked', 'loadedmetadata'].forEach(function (evt) {
            video.addEventListener(evt, function () { tickDiscordPresence(true); });
        });
    }

    function mountDiscordCustomizerCard() {
        const drawer = document.getElementById('ytm-studio-drawer');
        if (!drawer || document.getElementById('dmusic-discord-rpc-card')) return;

        const card = document.createElement('div');
        card.id = 'dmusic-discord-rpc-card';
        Object.assign(card.style, {
            marginTop: '14px',
            padding: '12px',
            borderRadius: '12px',
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.09)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
        });

        const headerRow = document.createElement('div');
        Object.assign(headerRow.style, {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px'
        });

        const titleWrap = document.createElement('div');
        const titleText = document.createElement('div');
        titleText.textContent = 'Discord Rich Presence';
        Object.assign(titleText.style, { fontSize: '12.5px', fontWeight: '600', color: '#f4f4f5' });

        const subText = document.createElement('div');
        subText.textContent = 'Show "Listening to D-Music" on Discord';
        Object.assign(subText.style, { fontSize: '11px', color: 'rgba(244, 244, 245, 0.62)', marginTop: '2px' });

        titleWrap.appendChild(titleText);
        titleWrap.appendChild(subText);

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        Object.assign(toggleBtn.style, {
            width: '40px',
            height: '22px',
            borderRadius: '999px',
            border: 'none',
            cursor: 'pointer',
            position: 'relative',
            transition: 'background 0.18s ease',
            flexShrink: '0'
        });
        const knob = document.createElement('span');
        Object.assign(knob.style, {
            position: 'absolute',
            top: '3px',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: '#ffffff',
            transition: 'left 0.18s ease'
        });
        toggleBtn.appendChild(knob);

        function syncToggleUi() {
            toggleBtn.style.background = rpcEnabled ? '#ff1e56' : 'rgba(255, 255, 255, 0.18)';
            knob.style.left = rpcEnabled ? '21px' : '3px';
            updateStatusIndicator();
        }

        toggleBtn.onclick = function () {
            rpcEnabled = !rpcEnabled;
            localStorage.setItem(STORAGE_ENABLED_KEY, rpcEnabled ? '1' : '0');
            syncToggleUi();
            if (rpcEnabled) tickDiscordPresence(true);
            else clearDiscordPresence();
        };

        headerRow.appendChild(titleWrap);
        headerRow.appendChild(toggleBtn);
        card.appendChild(headerRow);

        const statusLine = document.createElement('div');
        statusLine.id = 'dmusic-discord-rpc-status';
        Object.assign(statusLine.style, { fontSize: '11px', color: 'rgba(244, 244, 245, 0.65)' });
        card.appendChild(statusLine);

        const inputRow = document.createElement('div');
        Object.assign(inputRow.style, { display: 'flex', gap: '6px' });

        const idInput = document.createElement('input');
        idInput.type = 'text';
        idInput.placeholder = 'Discord Application ID';
        idInput.value = discordClientId;
        Object.assign(idInput.style, {
            flex: '1',
            minWidth: '0',
            height: '28px',
            padding: '0 8px',
            borderRadius: '7px',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            background: 'rgba(0, 0, 0, 0.35)',
            color: '#f4f4f5',
            fontSize: '11.5px',
            outline: 'none'
        });

        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.textContent = 'Save';
        Object.assign(saveBtn.style, {
            height: '28px',
            padding: '0 10px',
            borderRadius: '7px',
            border: 'none',
            background: 'rgba(255, 30, 86, 0.85)',
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: '600',
            cursor: 'pointer'
        });

        saveBtn.onclick = function () {
            discordClientId = idInput.value.trim() || DEFAULT_CLIENT_ID;
            localStorage.setItem(STORAGE_CLIENT_ID_KEY, discordClientId);
            saveBtn.textContent = 'Saved';
            setTimeout(function () { saveBtn.textContent = 'Save'; }, 1200);
            if (rpcEnabled) tickDiscordPresence(true);
        };

        inputRow.appendChild(idInput);
        inputRow.appendChild(saveBtn);
        card.appendChild(inputRow);

        drawer.appendChild(card);
        syncToggleUi();
    }

    setInterval(function () {
        mountDiscordCustomizerCard();
        bindVideoListeners();
        tickDiscordPresence(false);
    }, 2000);
})();
`;
  bridge = bridge + "\n" + pluginCode + "\n";
}

new Function(bridge);
fs.writeFileSync(bridgePath, bridge, "utf8");
console.log(
  "[OK] 4/4 studio-bridge.js ready:",
  bridge.includes("__ytmDiscordRpcPluginInstalled"),
);
