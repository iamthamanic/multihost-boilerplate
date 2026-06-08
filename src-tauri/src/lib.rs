mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            commands::pick_workspace_folder,
            commands::register_workspace_scope,
            commands::get_stored_workspace_root,
            commands::clear_stored_workspace_root,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
