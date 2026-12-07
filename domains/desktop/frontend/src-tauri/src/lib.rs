mod apps;
mod auth;
mod commands;
mod constants;
mod drop_guard;
mod file_drop;
mod history;
mod history_runtime;
mod history_webkit;
mod local_folder;
mod locking;
mod navigation;
mod settings;
mod supervisor;
mod sync_badge;
mod tray;
mod tray_badge;
mod window_room;
mod windows;

use constants::{EXPECT_RUN, WINDOW_DRIVE, WINDOW_LOGIN};
use history_runtime::HistoryStore;
use navigation::NavigationMemory;
use supervisor::Supervisor;
use tauri::{Manager, WindowEvent};

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .manage(Supervisor::default())
        .manage(NavigationMemory::default())
        .manage(HistoryStore::default())
        .manage(auth::AuthSession::default())
        .invoke_handler(tauri::generate_handler![
            commands::get_settings,
            commands::save_settings,
            commands::stop_sync,
            commands::sync_now,
            commands::sync_badge,
            commands::list_apps,
            commands::current_navigation,
            commands::navigate_to_app,
            commands::go_back,
            commands::go_forward,
            commands::current_history,
            commands::show_history_menu,
            commands::open_settings,
            commands::connect_account,
        ])
        .setup(|app| {
            tray::create(app.handle())?;
            windows::open_drive(app.handle())?;
            supervisor::start_if_configured(app.handle());
            Ok(())
        })
        .on_menu_event(history_webkit::handle_menu_event)
        .on_window_event(handle_drive_window_event)
        .run(tauri::generate_context!())
        .expect(EXPECT_RUN);
}

fn handle_drive_window_event(window: &tauri::Window, event: &WindowEvent) {
    if window.label() == WINDOW_LOGIN {
        if let WindowEvent::Destroyed = event {
            auth::cancel_login(window.app_handle());
        }
        return;
    }
    if window.label() != WINDOW_DRIVE {
        return;
    }
    if let WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();
        let _ = window.hide();
    }
}
