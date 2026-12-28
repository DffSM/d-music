#![cfg_attr(not(debug_assertions), allow(unused_variables))]

use std::collections::{HashMap, HashSet};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Manager, WebviewWindow};

use webview2_com::Microsoft::Web::WebView2::Win32::{
    ICoreWebView2_19, ICoreWebView2_3, COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW,
    COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL,
};
use webview2_com::TrySuspendCompletedHandler;
use windows::core::Interface;
use windows::Win32::Foundation::{CloseHandle, HANDLE};
use windows::Win32::System::Diagnostics::ToolHelp::{
    CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
};
use windows::Win32::System::Memory::{
    SetProcessWorkingSetSizeEx, SETPROCESSWORKINGSETSIZEEX_FLAGS,
};
use windows::Win32::System::Threading::{
    GetCurrentProcessId, OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_SET_QUOTA,
};

#[cfg(debug_assertions)]
macro_rules! dlog {
    ($($arg:tt)*) => {{
        eprintln!($($arg)*);
    }};
}
#[cfg(not(debug_assertions))]
macro_rules! dlog {
    ($($arg:tt)*) => {{}};
}

static GENERATION: AtomicU64 = AtomicU64::new(0);
static IS_IN_TRAY: AtomicBool = AtomicBool::new(false);
static IS_PLAYING: AtomicBool = AtomicBool::new(true);
static IS_SUSPENDED: AtomicBool = AtomicBool::new(false);
static CONFIRMED_HIDDEN: AtomicBool = AtomicBool::new(false);

fn apply_webview_tray_state(window: &WebviewWindow, in_tray: bool) {
    let _ = window.with_webview(move |webview| unsafe {
        let controller = webview.controller();
        if in_tray {
            if let Ok(core) = controller.CoreWebView2() {
                if let Ok(core19) = core.cast::<ICoreWebView2_19>() {
                    let r = core19
                        .SetMemoryUsageTargetLevel(COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_LOW);
                    dlog!("[tray_memory] SetMemoryUsageTargetLevel(LOW) -> {:?}", r);
                }
            }
            let rv = controller.SetIsVisible(false);
            dlog!("[tray_memory] SetIsVisible(false) -> {:?}", rv);
        } else {
            if let Ok(core) = controller.CoreWebView2() {
                if let Ok(core3) = core.cast::<ICoreWebView2_3>() {
                    if IS_SUSPENDED.swap(false, Ordering::SeqCst) {
                        let r = core3.Resume();
                        dlog!("[tray_memory] Resume() -> {:?}", r);
                    }
                }
                if let Ok(core19) = core.cast::<ICoreWebView2_19>() {
                    let r = core19
                        .SetMemoryUsageTargetLevel(COREWEBVIEW2_MEMORY_USAGE_TARGET_LEVEL_NORMAL);
                    dlog!("[tray_memory] SetMemoryUsageTargetLevel(NORMAL) -> {:?}", r);
                }
            }
            let rv = controller.SetIsVisible(true);
            dlog!("[tray_memory] SetIsVisible(true) -> {:?}", rv);
        }
    });
}

fn try_suspend_and_trim(app: AppHandle, gen: u64) {
    if let Some(w) = app.get_webview_window("main") {
        let app_cb = app.clone();
        let _ = w.with_webview(move |webview| unsafe {
            if GENERATION.load(Ordering::SeqCst) != gen
                || !IS_IN_TRAY.load(Ordering::SeqCst)
                || IS_PLAYING.load(Ordering::SeqCst)
            {
                return;
            }
            let Ok(core) = webview.controller().CoreWebView2() else {
                return;
            };
            let Ok(core3) = core.cast::<ICoreWebView2_3>() else {
                return;
            };
            let handler = TrySuspendCompletedHandler::create(Box::new(move |err, ok| {
                match err {
                    Ok(()) if ok => {
                        if GENERATION.load(Ordering::SeqCst) != gen
                            || !IS_IN_TRAY.load(Ordering::SeqCst)
                        {
                            dlog!("[tray_memory] TrySuspend selesai tapi batal -> Resume()");
                            if let Some(mw) = app_cb.get_webview_window("main") {
                                let _ = mw.with_webview(|wv| {
                                    if let Ok(c) = wv.controller().CoreWebView2() {
                                        if let Ok(c3) = c.cast::<ICoreWebView2_3>() {
                                            let _ = c3.Resume();
                                        }
                                    }
                                });
                            }
                        } else {
                            IS_SUSPENDED.store(true, Ordering::SeqCst);
                            dlog!("[tray_memory] TrySuspend -> OK (suspended)");
                            std::thread::spawn(move || {
                                std::thread::sleep(Duration::from_millis(250));
                                if GENERATION.load(Ordering::SeqCst) == gen
                                    && IS_SUSPENDED.load(Ordering::SeqCst)
                                {
                                    trim_dmusic_working_sets();
                                }
                            });
                        }
                    }
                    Ok(()) => dlog!("[tray_memory] TrySuspend -> declined (masih aktif/audio)"),
                    Err(e) => dlog!("[tray_memory] TrySuspend -> ERR: {:?}", e),
                }
                Ok(())
            }));
            let r = core3.TrySuspend(&handler);
            dlog!("[tray_memory] TrySuspend() invoke -> {:?}", r);
        });
    }
}

fn collect_process_tree(root_pid: u32) -> Vec<u32> {
    let mut children: HashMap<u32, Vec<u32>> = HashMap::new();
    unsafe {
        let Ok(snapshot) = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0) else {
            return vec![root_pid];
        };
        let mut entry = PROCESSENTRY32W {
            dwSize: std::mem::size_of::<PROCESSENTRY32W>() as u32,
            ..Default::default()
        };
        if Process32FirstW(snapshot, &mut entry).is_ok() {
            loop {
                children
                    .entry(entry.th32ParentProcessID)
                    .or_default()
                    .push(entry.th32ProcessID);
                if Process32NextW(snapshot, &mut entry).is_err() {
                    break;
                }
            }
        }
        let _ = CloseHandle(snapshot);
    }

    let mut result = Vec::new();
    let mut visited = HashSet::new();
    let mut stack = vec![root_pid];
    while let Some(pid) = stack.pop() {
        if !visited.insert(pid) {
            continue;
        }
        result.push(pid);
        if let Some(next) = children.get(&pid) {
            stack.extend(next);
        }
    }
    result
}

fn trim_dmusic_working_sets() {
    let root_pid = unsafe { GetCurrentProcessId() };
    let tree = collect_process_tree(root_pid);
    let mut ok_count = 0usize;
    for pid in &tree {
        unsafe {
            if let Ok(handle) =
                OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_SET_QUOTA, false, *pid)
            {
                let r = SetProcessWorkingSetSizeEx(
                    HANDLE(handle.0),
                    usize::MAX,
                    usize::MAX,
                    SETPROCESSWORKINGSETSIZEEX_FLAGS(0),
                );
                if r.is_ok() {
                    ok_count += 1;
                } else {
                    dlog!("[tray_memory] pid {} trim -> ERR: {:?}", pid, r);
                }
                let _ = CloseHandle(handle);
            }
        }
    }
    dlog!("[tray_memory] trimmed {}/{} pid(s)", ok_count, tree.len());
}

fn is_hidden_or_minimized(app: &AppHandle) -> bool {
    if let Some(w) = app.get_webview_window("main") {
        let vis = w.is_visible().unwrap_or(true);
        let min = w.is_minimized().unwrap_or(false);
        return !vis || min;
    }
    false
}

pub fn set_tray_memory_mode(app: &AppHandle, in_tray: bool, is_playing: Option<bool>) {
    let gen = GENERATION.fetch_add(1, Ordering::SeqCst) + 1;
    let already_hidden = is_hidden_or_minimized(app);
    IS_IN_TRAY.store(in_tray, Ordering::SeqCst);
    CONFIRMED_HIDDEN.store(in_tray && already_hidden, Ordering::SeqCst);
    if let Some(playing) = is_playing {
        IS_PLAYING.store(playing, Ordering::SeqCst);
    }
    dlog!(
        "[tray_memory] set_tray_memory_mode(in_tray={}, playing={:?}, already_hidden={}, gen={})",
        in_tray,
        IS_PLAYING.load(Ordering::SeqCst),
        already_hidden,
        gen
    );

    if !in_tray || already_hidden {
        if let Some(w) = app.get_webview_window("main") {
            apply_webview_tray_state(&w, in_tray);
        }
    }

    if in_tray {
        let app_clone = app.clone();
        std::thread::spawn(move || {
            if !CONFIRMED_HIDDEN.load(Ordering::SeqCst) {
                for _ in 0..40 {
                    if GENERATION.load(Ordering::SeqCst) != gen {
                        return;
                    }
                    if is_hidden_or_minimized(&app_clone) {
                        CONFIRMED_HIDDEN.store(true, Ordering::SeqCst);
                        dlog!("[tray_memory] window confirmed hidden");
                        if let Some(w) = app_clone.get_webview_window("main") {
                            apply_webview_tray_state(&w, true);
                        }
                        break;
                    }
                    std::thread::sleep(Duration::from_millis(50));
                }
                if !CONFIRMED_HIDDEN.load(Ordering::SeqCst) {
                    dlog!("[tray_memory] batal: window tetap visible -> abort tray mode");
                    IS_IN_TRAY.store(false, Ordering::SeqCst);
                    return;
                }
            }

            // Tahap 1 (2 detik): trim awal setelah LOW + SetIsVisible(false)
            std::thread::sleep(Duration::from_secs(2));
            if GENERATION.load(Ordering::SeqCst) != gen || !is_hidden_or_minimized(&app_clone) {
                return;
            }
            if let Some(w) = app_clone.get_webview_window("main") {
                apply_webview_tray_state(&w, true);
            }
            trim_dmusic_working_sets();

            // Tahap 2 (5 detik): TrySuspend khusus saat lagu sedang paused
            std::thread::sleep(Duration::from_secs(3));
            if GENERATION.load(Ordering::SeqCst) != gen || !is_hidden_or_minimized(&app_clone) {
                return;
            }
            if !IS_PLAYING.load(Ordering::SeqCst) && !IS_SUSPENDED.load(Ordering::SeqCst) {
                try_suspend_and_trim(app_clone.clone(), gen);
            }

            // Tahap 3 (20 detik): satu trim lanjutan untuk sisa GC Chromium (tanpa loop)
            std::thread::sleep(Duration::from_secs(15));
            if GENERATION.load(Ordering::SeqCst) != gen || !is_hidden_or_minimized(&app_clone) {
                return;
            }
            trim_dmusic_working_sets();
        });
    }
}

pub fn prepare_for_media_action(app: &AppHandle) {
    GENERATION.fetch_add(1, Ordering::SeqCst);
    if !IS_SUSPENDED.swap(false, Ordering::SeqCst) {
        return;
    }
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.with_webview(|wv| unsafe {
            if let Ok(core) = wv.controller().CoreWebView2() {
                if let Ok(core3) = core.cast::<ICoreWebView2_3>() {
                    let r = core3.Resume();
                    dlog!("[tray_memory] media action Resume() -> {:?}", r);
                }
            }
        });
    }
}

pub fn handle_window_focused(app: &AppHandle) {
    if IS_IN_TRAY.load(Ordering::SeqCst)
        && CONFIRMED_HIDDEN.load(Ordering::SeqCst)
        && !is_hidden_or_minimized(app)
    {
        dlog!("[tray_memory] window focused saat in_tray=true -> restore state");
        set_tray_memory_mode(app, false, None);
    }
}

#[tauri::command]
pub fn ytm_set_tray_memory(app: AppHandle, in_tray: bool, is_playing: Option<bool>) {
    dlog!(
        "[tray_memory] IPC ytm_set_tray_memory(in_tray={}, is_playing={:?})",
        in_tray,
        is_playing
    );
    set_tray_memory_mode(&app, in_tray, is_playing);
}
