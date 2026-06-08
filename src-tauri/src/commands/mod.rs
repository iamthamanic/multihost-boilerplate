//! Workspace FS scope commands for local .multihost projects.

use std::fs;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_fs::FsExt;

const STORE_FILE: &str = "workspace-root.txt";

fn store_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map_err(|e| e.to_string())
        .map(|p| p.join(STORE_FILE))
}

fn validate_workspace_root(path: &str) -> Result<PathBuf, String> {
    let p = Path::new(path);
    if !p.is_absolute() {
        return Err("Workspace path must be absolute.".to_string());
    }
    fs::canonicalize(p).map_err(|e| e.to_string())
}

fn persist_root(app: &AppHandle, canonical: &Path) -> Result<(), String> {
    let store = store_path(app)?;
    if let Some(parent) = store.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(&store, canonical.to_string_lossy().as_bytes()).map_err(|e| e.to_string())
}

fn load_root(app: &AppHandle) -> Result<Option<PathBuf>, String> {
    let store = store_path(app)?;
    if !store.exists() {
        return Ok(None);
    }
    let raw = fs::read_to_string(&store).map_err(|e| e.to_string())?;
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    Ok(Some(PathBuf::from(trimmed)))
}

fn allow_workspace_directory(app: &AppHandle, canonical: &Path) -> Result<(), String> {
    app.fs_scope()
        .allow_directory(canonical, true)
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn pick_workspace_folder(app: AppHandle) -> Result<String, String> {
    let dialog_app = app.clone();
    let picked = tauri::async_runtime::spawn_blocking(move || {
        dialog_app
            .dialog()
            .file()
            .set_title("Multihost-Workspace wählen")
            .blocking_pick_folder()
    })
    .await
    .map_err(|e| e.to_string())?
    .ok_or_else(|| "Folder selection cancelled".to_string())?;

    let path = picked
        .into_path()
        .map_err(|e| e.to_string())?
        .to_string_lossy()
        .to_string();
    let canonical = validate_workspace_root(&path)?;
    allow_workspace_directory(&app, &canonical)?;
    persist_root(&app, &canonical)?;
    Ok(canonical.to_string_lossy().to_string())
}

#[tauri::command]
pub fn register_workspace_scope(app: AppHandle, path: String) -> Result<(), String> {
    let canonical = validate_workspace_root(&path)?;
    persist_root(&app, &canonical)?;
    allow_workspace_directory(&app, &canonical)
}

#[tauri::command]
pub fn get_stored_workspace_root(app: AppHandle) -> Result<Option<String>, String> {
    Ok(load_root(&app)?.map(|p| p.to_string_lossy().to_string()))
}

#[tauri::command]
pub fn clear_stored_workspace_root(app: AppHandle) -> Result<(), String> {
    let store = store_path(&app)?;
    if store.exists() {
        fs::remove_file(store).map_err(|e| e.to_string())?;
    }
    Ok(())
}
