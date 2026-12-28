fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&[
                "ytm_discord_rpc_update",
                "ytm_discord_rpc_clear",
                "get_history",
                "save_history",
                "get_state",
                "save_config",
                "open_folder",
                "set_window_glass",
                "fetch_lyrics",
                "ytm_set_thumb_playing",
                "ytm_force_exit",
                "ytm_set_tray_memory",
                "ytm_check_update",
                "ytm_install_update",
                "open_auth_popup",
                "focus_auth_popup",
                "close_auth_popup",
                "get_local_playlists",
                "save_local_playlists",
            ]),
        ),
    )
    .expect("failed to run tauri-build");
}
