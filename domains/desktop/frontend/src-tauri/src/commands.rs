use crate::apps::{self, ProtonApp};
use crate::auth;
use crate::history::HistoryState;
use crate::history_runtime;
use crate::navigation::{self, NavigationState};
use crate::settings::{self, Settings};
use crate::supervisor;
use crate::sync_badge::SyncBadge;
use crate::windows;
use tauri::AppHandle;

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Settings {
    settings::load(&app)
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    settings::save(&app, &settings)?;
    supervisor::restart(&app, &settings)
}

#[tauri::command]
pub fn stop_sync(app: AppHandle) {
    supervisor::stop(&app);
}

#[tauri::command]
pub fn sync_now(app: AppHandle) -> Result<(), String> {
    supervisor::sync_now(&app)
}

#[tauri::command]
pub fn sync_badge(app: AppHandle) -> SyncBadge {
    supervisor::current_badge(&app)
}

#[tauri::command]
pub fn list_apps() -> Vec<ProtonApp> {
    apps::APPS.to_vec()
}

#[tauri::command]
pub fn current_navigation(app: AppHandle) -> NavigationState {
    navigation::current(&app)
}

#[tauri::command]
pub fn navigate_to_app(app: AppHandle, app_id: String) -> Result<(), String> {
    navigation::navigate_to_app(&app, &app_id)
}

#[tauri::command]
pub fn go_back(app: AppHandle) -> Result<(), String> {
    navigation::go_back(&app)
}

#[tauri::command]
pub fn go_forward(app: AppHandle) -> Result<(), String> {
    navigation::go_forward(&app)
}

#[tauri::command]
pub fn current_history(app: AppHandle) -> HistoryState {
    history_runtime::current_state(&app)
}

#[tauri::command]
pub fn show_history_menu(app: AppHandle, x: f64, y: f64) -> Result<(), String> {
    history_runtime::show_menu(&app, x, y)
}

#[tauri::command]
pub fn connect_account(app: AppHandle) -> Result<(), String> {
    auth::start_login(&app)
}

#[tauri::command]
pub fn open_settings(app: AppHandle) -> Result<(), String> {
    windows::open_settings(&app).map_err(|error| error.to_string())
}
