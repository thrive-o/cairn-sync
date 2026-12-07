use crate::auth;
use crate::constants::*;
use crate::locking::Locked;
use crate::settings::{self, Settings};
use crate::sync_badge::{is_auth_required, BadgeTracker, SyncBadge};
use crate::tray;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_shell::process::{CommandChild, CommandEvent};
use tauri_plugin_shell::ShellExt;

#[derive(Default)]
pub struct Supervisor {
    child: Mutex<Option<CommandChild>>,
    badge: Mutex<SyncBadge>,
}

pub fn start_if_configured(app: &AppHandle) {
    let settings = settings::load(app);
    if settings.is_complete() {
        let _ = start(app, &settings);
    }
}

pub fn restart(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    stop(app);
    start(app, settings)
}

pub fn stop(app: &AppHandle) {
    let supervisor = app.state::<Supervisor>();
    let child = supervisor.child.locked().take();
    if let Some(mut child) = child {
        let _ = child.write(COMMAND_STOP);
        let _ = child.kill();
    }
}

pub fn current_badge(app: &AppHandle) -> SyncBadge {
    *app.state::<Supervisor>().badge.locked()
}

pub fn sync_now(app: &AppHandle) -> Result<(), String> {
    let supervisor = app.state::<Supervisor>();
    let mut guard = supervisor.child.locked();
    let child = guard.as_mut().ok_or(ERROR_NOT_RUNNING)?;
    child
        .write(COMMAND_SYNC_NOW)
        .map_err(|error| error.to_string())
}

fn start(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    if !settings.is_complete() {
        return Err(ERROR_MISSING_FOLDERS.to_string());
    }
    let state_file = state_file_path(app)?;
    let bundle = sync_bundle_path(app)?;
    let (events, child) = app
        .shell()
        .sidecar(CLI_BINARY)
        .map_err(|error| error.to_string())?
        .args([RUNTIME_RUN_ARGUMENT, bundle.to_string_lossy().as_ref()])
        .env(ENV_RUNTIME_MODE, RUNTIME_MODE_ON)
        .env(ENV_LOCAL_FOLDER, settings.local_folder.trim())
        .env(ENV_REMOTE_FOLDER, settings.remote_folder.trim())
        .env(ENV_STATE_FILE, state_file.to_string_lossy().to_string())
        .env(ENV_CLI_PATH, cli_path().to_string_lossy().to_string())
        .spawn()
        .map_err(|error| error.to_string())?;
    *app.state::<Supervisor>().child.locked() = Some(child);
    forward_events(app.clone(), events);
    Ok(())
}

fn forward_events(app: AppHandle, mut events: tauri::async_runtime::Receiver<CommandEvent>) {
    tauri::async_runtime::spawn(async move {
        let mut tracker = BadgeTracker::default();
        while let Some(event) = events.recv().await {
            match event {
                CommandEvent::Stdout(line) => {
                    let text = line_text(&line);
                    emit_text(&app, EVENT_SYNC, &text);
                    if is_auth_required(&text) {
                        let _ = auth::start_login(&app);
                    }
                    if let Some(badge) = tracker.observe(&text) {
                        set_badge(&app, badge);
                    }
                }
                CommandEvent::Stderr(line) => emit_text(&app, EVENT_LOG, &line_text(&line)),
                CommandEvent::Terminated(_) => {
                    let _ = app.emit(EVENT_STOPPED, ());
                    set_badge(&app, SyncBadge::Idle);
                    break;
                }
                _ => {}
            }
        }
    });
}

fn set_badge(app: &AppHandle, badge: SyncBadge) {
    *app.state::<Supervisor>().badge.locked() = badge;
    tray::set_badge(app, badge);
    let _ = app.emit(EVENT_BADGE, badge);
}

fn line_text(line: &[u8]) -> String {
    String::from_utf8_lossy(line).trim().to_string()
}

fn emit_text(app: &AppHandle, event: &str, text: &str) {
    if !text.is_empty() {
        let _ = app.emit(event, text);
    }
}

fn state_file_path(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?;
    Ok(directory.join(STATE_FILE))
}

fn sync_bundle_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .resolve(SYNC_BUNDLE, tauri::path::BaseDirectory::Resource)
        .map_err(|error| error.to_string())
}

fn cli_path() -> PathBuf {
    std::env::current_exe()
        .ok()
        .and_then(|exe| exe.parent().map(|dir| dir.join(CLI_BINARY)))
        .filter(|candidate| candidate.exists())
        .unwrap_or_else(|| PathBuf::from(CLI_BINARY))
}
