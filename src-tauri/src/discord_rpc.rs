use serde::Deserialize;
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

fn read_frame_json(file: &mut File) -> Result<Value, String> {
    let mut header = [0u8; 8];
    file.read_exact(&mut header).map_err(|e| format!("Read header: {}", e))?;
    let len = u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
    if len == 0 || len > 65536 {
        return Err(format!("Invalid frame length: {}", len));
    }
    let mut buf = vec![0u8; len];
    file.read_exact(&mut buf).map_err(|e| format!("Read body: {}", e))?;
    serde_json::from_slice(&buf).map_err(|e| format!("JSON parse: {}", e))
}

#[cfg(windows)]
fn connect_discord_pipe(client_id: &str) -> Result<File, String> {
    let mut last_err = String::from("Discord Desktop pipe not found");
    for i in 0..10 {
        let pipe_path = format!(r"\\.\pipe\discord-ipc-{}", i);
        match OpenOptions::new().read(true).write(true).open(&pipe_path) {
            Ok(mut file) => {
                let handshake = json!({
                    "v": 1,
                    "client_id": client_id
                });
                if let Err(e) = write_frame(&mut file, 0, &handshake) {
                    last_err = format!("Handshake write: {}", e);
                    continue;
                }
                match read_frame_json(&mut file) {
                    Ok(resp) => {
                        if resp.get("evt").and_then(|v| v.as_str()) == Some("ERROR") {
                            let msg = resp
                                .pointer("/data/message")
                                .and_then(|v| v.as_str())
                                .unwrap_or("Handshake rejected");
                            return Err(format!("Discord rejected ID: {}", msg));
                        }
                        return Ok(file);
                    }
                    Err(e) => {
                        last_err = e;
                    }
                }
            }
            Err(e) => {
                if i == 0 {
                    last_err = format!("Waiting for Discord Desktop ({})", e.kind());
                }
            }
        }
    }
    Err(last_err)
}

#[cfg(not(windows))]
fn connect_discord_pipe(_client_id: &str) -> Result<File, String> {
    Err("Discord RPC only supported on Windows".to_string())
}

fn send_ipc_command(state: &DiscordRpcState, client_id: &str, cmd_payload: &Value) -> Result<String, String> {
    let clean_id = client_id.trim();
    if clean_id.is_empty() {
        return Err("Application ID is empty".to_string());
    }

    let mut pipe_guard = state.pipe.lock().map_err(|_| "Pipe lock error".to_string())?;
    let mut id_guard = state.connected_client_id.lock().map_err(|_| "ID lock error".to_string())?;

    if *id_guard != clean_id {
        *pipe_guard = None;
        *id_guard = clean_id.to_string();
    }

    if pipe_guard.is_none() {
        *pipe_guard = Some(connect_discord_pipe(clean_id)?);
    }

    if let Some(ref mut file) = *pipe_guard {
        if write_frame(file, 1, cmd_payload).is_ok() {
            if let Ok(resp) = read_frame_json(file) {
                if resp.get("evt").and_then(|v| v.as_str()) == Some("ERROR") {
                    let msg = resp
                        .pointer("/data/message")
                        .and_then(|v| v.as_str())
                        .unwrap_or("SET_ACTIVITY error");
                    return Err(format!("Discord error: {}", msg));
                }
                return Ok("OK".to_string());
            }
        }
    }

    // Reconnect sekali jika pipe terputus
    let mut new_file = connect_discord_pipe(clean_id)?;
    write_frame(&mut new_file, 1, cmd_payload).map_err(|e| format!("Write failed: {}", e))?;
    let resp = read_frame_json(&mut new_file)?;
    if resp.get("evt").and_then(|v| v.as_str()) == Some("ERROR") {
        let msg = resp
            .pointer("/data/message")
            .and_then(|v| v.as_str())
            .unwrap_or("SET_ACTIVITY error");
        return Err(format!("Discord error: {}", msg));
    }
    *pipe_guard = Some(new_file);
    Ok("OK".to_string())
}

fn now_nonce() -> String {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis().to_string())
        .unwrap_or_else(|_| "1".to_string())
}

fn fit_rpc_str(input: &str, fallback: &str) -> String {
    let mut s = input.trim().to_string();
    if s.is_empty() {
        s = fallback.to_string();
    }
    while s.chars().count() < 2 {
        s.push(' ');
    }
    if s.chars().count() > 120 {
        s = s.chars().take(120).collect();
    }
    s
}

#[tauri::command]
pub fn ytm_discord_rpc_update(
    state: tauri::State<'_, DiscordRpcState>,
    payload: DiscordRpcPayload,
) -> Result<String, String> {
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

    let clean_cover = payload.cover_url.trim();
    if clean_cover.starts_with("http") && clean_cover.len() <= 250 {
        assets["large_image"] = json!(clean_cover);
        assets["large_text"] = json!(fit_rpc_str(&payload.album, "D-Music"));
    } else {
        assets["large_image"] = json!("dmusic_logo");
        assets["large_text"] = json!("D-Music");
    }

    let mut activity = json!({
        "type": 2,
        "details": fit_rpc_str(&payload.title, "Unknown Track"),
        "state": fit_rpc_str(&payload.artist, "YouTube Music"),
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
) -> Result<String, String> {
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
