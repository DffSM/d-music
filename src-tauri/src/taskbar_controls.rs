use std::sync::atomic::{AtomicBool, AtomicIsize, AtomicU32, Ordering};
use std::sync::OnceLock;
use tauri::{App, AppHandle, Listener, Manager};

#[cfg(target_os = "windows")]
use windows::{
    core::w,
    Win32::{
        Foundation::{HWND, LPARAM, LRESULT, WPARAM},
        System::Com::{CoCreateInstance, CoInitializeEx, CLSCTX_INPROC_SERVER, COINIT_APARTMENTTHREADED},
        UI::{
            Shell::{
                ITaskbarList3, TaskbarList, THBF_ENABLED, THUMBBUTTON, THB_FLAGS, THB_ICON, THB_TOOLTIP,
            },
            WindowsAndMessaging::{
                CallWindowProcW, CreateIcon, DefWindowProcW, PostMessageW, RegisterWindowMessageW,
                SetWindowLongPtrW, GWLP_WNDPROC, HICON, WM_APP, WM_COMMAND, WNDPROC,
            },
        },
    },
};

static IS_PLAYING: AtomicBool = AtomicBool::new(false);
static APP_HANDLE: OnceLock<AppHandle> = OnceLock::new();

#[cfg(target_os = "windows")]
static MAIN_HWND: AtomicIsize = AtomicIsize::new(0);
#[cfg(target_os = "windows")]
static OLD_WNDPROC: AtomicIsize = AtomicIsize::new(0);
#[cfg(target_os = "windows")]
static MSG_TASKBAR_CREATED: AtomicU32 = AtomicU32::new(0);
#[cfg(target_os = "windows")]
static BUTTONS_ADDED: AtomicBool = AtomicBool::new(false);

#[cfg(target_os = "windows")]
static ICON_PREV: AtomicIsize = AtomicIsize::new(0);
#[cfg(target_os = "windows")]
static ICON_PLAY: AtomicIsize = AtomicIsize::new(0);
#[cfg(target_os = "windows")]
static ICON_PAUSE: AtomicIsize = AtomicIsize::new(0);
#[cfg(target_os = "windows")]
static ICON_NEXT: AtomicIsize = AtomicIsize::new(0);

#[cfg(target_os = "windows")]
const MSG_INIT_THUMBBAR: u32 = WM_APP + 101;
#[cfg(target_os = "windows")]
const MSG_SYNC_THUMBBAR: u32 = WM_APP + 102;

#[cfg(target_os = "windows")]
const BTN_ID_PREV: u32 = 1001;
#[cfg(target_os = "windows")]
const BTN_ID_TOGGLE: u32 = 1002;
#[cfg(target_os = "windows")]
const BTN_ID_NEXT: u32 = 1003;
#[cfg(target_os = "windows")]
const THBN_CLICKED_CODE: u16 = 0x1800;

#[cfg(target_os = "windows")]
fn set_pixel(buf: &mut [u8; 24 * 24 * 4], x: i32, y: i32, alpha: u8) {
    if !(0..24).contains(&x) || !(0..24).contains(&y) {
        return;
    }
    let idx = ((y as usize) * 24 + (x as usize)) * 4;
    buf[idx] = 255;     // B
    buf[idx + 1] = 255; // G
    buf[idx + 2] = 255; // R
    buf[idx + 3] = alpha;
}

#[cfg(target_os = "windows")]
unsafe fn create_glyph_icon(kind: u8) -> isize {
    let mut xor_bgra = [0u8; 24 * 24 * 4];
    match kind {
        0 => {
            // Previous (|<)
            for y in 6i32..18 {
                set_pixel(&mut xor_bgra, 6, y, 255);
                set_pixel(&mut xor_bgra, 7, y, 255);
            }
            for row in 0i32..12 {
                let y = 6 + row;
                let dist = (row - 5).abs().min((row - 6).abs());
                let x_start = 9 + dist;
                for x in x_start..=17 {
                    set_pixel(&mut xor_bgra, x, y, 255);
                }
            }
        }
        1 => {
            // Play (▶)
            for row in 0i32..14 {
                let y = 5 + row;
                let dist = (row - 6).abs().min((row - 7).abs());
                let x_end = 18 - dist;
                for x in 7..=x_end {
                    set_pixel(&mut xor_bgra, x, y, 255);
                }
            }
        }
        2 => {
            // Pause (⏸)
            for y in 6i32..18 {
                for x in 7i32..=9 {
                    set_pixel(&mut xor_bgra, x, y, 255);
                }
                for x in 14i32..=16 {
                    set_pixel(&mut xor_bgra, x, y, 255);
                }
            }
        }
        3 => {
            // Next (>|)
            for row in 0i32..12 {
                let y = 6 + row;
                let dist = (row - 5).abs().min((row - 6).abs());
                let x_end = 14 - dist;
                for x in 6..=x_end {
                    set_pixel(&mut xor_bgra, x, y, 255);
                }
            }
            for y in 6i32..18 {
                set_pixel(&mut xor_bgra, 16, y, 255);
                set_pixel(&mut xor_bgra, 17, y, 255);
            }
        }
        _ => {}
    }

    let and_mask = [0u8; 24 * 4];
    CreateIcon(None, 24, 24, 1, 32, and_mask.as_ptr(), xor_bgra.as_ptr())
        .map(|h| h.0 as isize)
        .unwrap_or(0)
}

#[cfg(target_os = "windows")]
unsafe fn ensure_icons() {
    if ICON_PREV.load(Ordering::Relaxed) == 0 {
        ICON_PREV.store(create_glyph_icon(0), Ordering::Relaxed);
        ICON_PLAY.store(create_glyph_icon(1), Ordering::Relaxed);
        ICON_PAUSE.store(create_glyph_icon(2), Ordering::Relaxed);
        ICON_NEXT.store(create_glyph_icon(3), Ordering::Relaxed);
    }
}

#[cfg(target_os = "windows")]
fn encode_tip(text: &str) -> [u16; 260] {
    let mut tip = [0u16; 260];
    for (i, unit) in text.encode_utf16().take(259).enumerate() {
        tip[i] = unit;
    }
    tip
}

#[cfg(target_os = "windows")]
unsafe fn build_buttons(playing: bool) -> [THUMBBUTTON; 3] {
    ensure_icons();
    let prev_icon = HICON(ICON_PREV.load(Ordering::Relaxed) as *mut _);
    let mid_icon_ptr = if playing {
        ICON_PAUSE.load(Ordering::Relaxed)
    } else {
        ICON_PLAY.load(Ordering::Relaxed)
    };
    let mid_icon = HICON(mid_icon_ptr as *mut _);
    let next_icon = HICON(ICON_NEXT.load(Ordering::Relaxed) as *mut _);

    [
        THUMBBUTTON {
            dwMask: THB_ICON | THB_TOOLTIP | THB_FLAGS,
            iId: BTN_ID_PREV,
            iBitmap: 0,
            hIcon: prev_icon,
            szTip: encode_tip("Previous"),
            dwFlags: THBF_ENABLED,
        },
        THUMBBUTTON {
            dwMask: THB_ICON | THB_TOOLTIP | THB_FLAGS,
            iId: BTN_ID_TOGGLE,
            iBitmap: 0,
            hIcon: mid_icon,
            szTip: encode_tip(if playing { "Pause" } else { "Play" }),
            dwFlags: THBF_ENABLED,
        },
        THUMBBUTTON {
            dwMask: THB_ICON | THB_TOOLTIP | THB_FLAGS,
            iId: BTN_ID_NEXT,
            iBitmap: 0,
            hIcon: next_icon,
            szTip: encode_tip("Next"),
            dwFlags: THBF_ENABLED,
        },
    ]
}

#[cfg(target_os = "windows")]
unsafe fn apply_thumbbar(hwnd: HWND, force_readd: bool) {
    let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
    let Ok(taskbar): windows::core::Result<ITaskbarList3> =
        CoCreateInstance(&TaskbarList, None, CLSCTX_INPROC_SERVER)
    else {
        return;
    };
    if taskbar.HrInit().is_err() {
        return;
    }

    let playing = IS_PLAYING.load(Ordering::Relaxed);
    let buttons = build_buttons(playing);

    if force_readd || !BUTTONS_ADDED.load(Ordering::Relaxed) {
        if taskbar.ThumbBarAddButtons(hwnd, &buttons).is_ok() {
            BUTTONS_ADDED.store(true, Ordering::Relaxed);
        }
    } else {
        let _ = taskbar.ThumbBarUpdateButtons(hwnd, &buttons);
    }
}

#[cfg(target_os = "windows")]
fn trigger_media_action(action: &str) {
    let Some(app) = APP_HANDLE.get() else {
        return;
    };
    let win = app
        .get_webview_window("main")
        .or_else(|| app.webview_windows().values().next().cloned());

    let Some(w) = win else {
        return;
    };

    let script = match action {
        "prev" => r#"
            (function(){
                const btn = document.querySelector('ytmusic-player-bar tp-yt-paper-icon-button.previous-button, ytmusic-player-bar .previous-button');
                if (btn) { btn.click(); return; }
                const mp = document.getElementById('movie_player');
                if (mp && typeof mp.previousVideo === 'function') mp.previousVideo();
            })();
        "#,
        "toggle" => r#"
            (function(){
                const btn = document.querySelector('ytmusic-player-bar #play-pause-button');
                if (btn) { btn.click(); return; }
                const v = document.querySelector('video');
                if (v) { if (v.paused) v.play(); else v.pause(); }
            })();
        "#,
        "next" => r#"
            (function(){
                const btn = document.querySelector('ytmusic-player-bar tp-yt-paper-icon-button.next-button, ytmusic-player-bar .next-button');
                if (btn) { btn.click(); return; }
                const mp = document.getElementById('movie_player');
                if (mp && typeof mp.nextVideo === 'function') mp.nextVideo();
            })();
        "#,
        _ => return,
    };

    let _ = w.eval(script);
}

#[cfg(target_os = "windows")]
unsafe extern "system" fn subclass_wndproc(
    hwnd: HWND,
    msg: u32,
    wparam: WPARAM,
    lparam: LPARAM,
) -> LRESULT {
    let tb_created = MSG_TASKBAR_CREATED.load(Ordering::Relaxed);
    if tb_created != 0 && msg == tb_created {
        BUTTONS_ADDED.store(false, Ordering::Relaxed);
        apply_thumbbar(hwnd, true);
    } else if msg == MSG_INIT_THUMBBAR {
        apply_thumbbar(hwnd, false);
        return LRESULT(0);
    } else if msg == MSG_SYNC_THUMBBAR {
        let playing = wparam.0 != 0;
        IS_PLAYING.store(playing, Ordering::Relaxed);
        apply_thumbbar(hwnd, false);
        return LRESULT(0);
    } else if msg == WM_COMMAND {
        let raw = wparam.0 as u32;
        let code = ((raw >> 16) & 0xFFFF) as u16;
        let id = (raw & 0xFFFF) as u32;
        if code == THBN_CLICKED_CODE {
            match id {
                BTN_ID_PREV => trigger_media_action("prev"),
                BTN_ID_TOGGLE => trigger_media_action("toggle"),
                BTN_ID_NEXT => trigger_media_action("next"),
                _ => {}
            }
            return LRESULT(0);
        }
    }

    let old_ptr = OLD_WNDPROC.load(Ordering::Relaxed);
    if old_ptr != 0 {
        let old_proc: WNDPROC = std::mem::transmute(old_ptr);
        CallWindowProcW(old_proc, hwnd, msg, wparam, lparam)
    } else {
        DefWindowProcW(hwnd, msg, wparam, lparam)
    }
}

pub fn init(app: &App) {
    let _ = APP_HANDLE.set(app.handle().clone());
    app.listen("ytm-thumb-playing", |event| {
        let payload = event.payload();
        let playing = payload.contains("true");
        ytm_set_thumb_playing(playing);
    });

    #[cfg(target_os = "windows")]
    {
        let win = app
            .get_webview_window("main")
            .or_else(|| app.webview_windows().values().next().cloned());

        if let Some(w) = win {
            if let Ok(raw_hwnd) = w.hwnd() {
                let hwnd = HWND(raw_hwnd.0);
                let hwnd_val = hwnd.0 as isize;
                if MAIN_HWND.swap(hwnd_val, Ordering::SeqCst) == 0 {
                    unsafe {
                        let msg_id = RegisterWindowMessageW(w!("TaskbarButtonCreated"));
                        MSG_TASKBAR_CREATED.store(msg_id, Ordering::SeqCst);

                        let prev = SetWindowLongPtrW(
                            hwnd,
                            GWLP_WNDPROC,
                            subclass_wndproc as *const () as usize as isize,
                        );
                        OLD_WNDPROC.store(prev, Ordering::SeqCst);

                        let _ = PostMessageW(Some(hwnd), MSG_INIT_THUMBBAR, WPARAM(0), LPARAM(0));
                        let hwnd_raw = hwnd_val;
                        std::thread::spawn(move || {
                            std::thread::sleep(std::time::Duration::from_millis(700));
                            let _ = PostMessageW(Some(HWND(hwnd_raw as *mut _)), MSG_INIT_THUMBBAR, WPARAM(0), LPARAM(0));
                            });
                    }
                }
            }
        }
    }
}

#[tauri::command]
pub fn ytm_set_thumb_playing(playing: bool) {
    IS_PLAYING.store(playing, Ordering::Relaxed);

    #[cfg(target_os = "windows")]
    {
        let hwnd_val = MAIN_HWND.load(Ordering::Relaxed);
        if hwnd_val != 0 {
            let hwnd = HWND(hwnd_val as *mut _);
            unsafe {
                let _ = PostMessageW(
                    Some(hwnd),
                    MSG_SYNC_THUMBBAR,
                    WPARAM(if playing { 1 } else { 0 }),
                    LPARAM(0),
                );
            }
        }
    }
}

#[tauri::command]
pub fn ytm_force_exit(app: AppHandle) {
    app.exit(0);
    std::process::exit(0);
}
