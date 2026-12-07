use crate::constants::*;
use crate::locking::Locked;
use crate::{settings, supervisor};
use serde::Serialize;
use std::fs;
use std::os::unix::fs::PermissionsExt;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Url, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_shell::process::{CommandChild, CommandEvent};
use tauri_plugin_shell::ShellExt;

#[derive(Serialize, Clone, Copy, PartialEq, Eq, Debug)]
#[serde(rename_all = "lowercase")]
pub enum AuthState {
    Waiting,
    Connected,
    Failed,
}

#[derive(Default)]
pub struct AuthSession {
    child: Mutex<Option<CommandChild>>,
    probed: AtomicBool,
}

pub fn check_once_after_web_login(app: &AppHandle) {
    let session = app.state::<AuthSession>();
    if session.probed.swap(true, Ordering::SeqCst) {
        return;
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if cli_requires_login(&app).await {
            let _ = start_login(&app);
        }
    });
}

pub fn start_login(app: &AppHandle) -> Result<(), String> {
    let session = app.state::<AuthSession>();
    if session.child.locked().is_some() {
        return focus_login_window(app);
    }
    let (events, child) = app
        .shell()
        .sidecar(CLI_BINARY)
        .map_err(|error| error.to_string())?
        .args(AUTH_LOGIN_ARGS)
        .env(ENV_PATH, path_without_browser_opener(app)?)
        .spawn()
        .map_err(|error| error.to_string())?;
    *session.child.locked() = Some(child);
    publish(app, AuthState::Waiting);
    forward_login_events(app.clone(), events);
    Ok(())
}

pub fn cancel_login(app: &AppHandle) {
    let child = app.state::<AuthSession>().child.locked().take();
    if let Some(child) = child {
        let _ = child.kill();
    }
}

pub fn path_with_prefix(directory: &Path, current_path: &str) -> String {
    format!(
        "{}{PATH_SEPARATOR}{current_path}",
        directory.to_string_lossy()
    )
}

pub fn parse_sign_in_url(line: &str) -> Option<Url> {
    let value: serde_json::Value = serde_json::from_str(line).ok()?;
    value.get(FIELD_SIGN_IN_URL)?.as_str()?.parse().ok()
}

pub fn needs_login(cli_error_output: &str) -> bool {
    cli_error_output.contains(NOT_LOGGED_IN_MESSAGE)
}

fn path_without_browser_opener(app: &AppHandle) -> Result<String, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?
        .join(OPENER_DIRECTORY);
    install_noop_opener(&directory).map_err(|error| error.to_string())?;
    let current = std::env::var(ENV_PATH).unwrap_or_default();
    Ok(path_with_prefix(&directory, &current))
}

fn install_noop_opener(directory: &Path) -> std::io::Result<()> {
    fs::create_dir_all(directory)?;
    let script = directory.join(OPENER_COMMAND);
    fs::write(&script, OPENER_SCRIPT)?;
    fs::set_permissions(&script, fs::Permissions::from_mode(OPENER_MODE))
}

async fn cli_requires_login(app: &AppHandle) -> bool {
    let Ok(command) = app.shell().sidecar(CLI_BINARY) else {
        return false;
    };
    match command.args(LOGIN_PROBE_ARGS).output().await {
        Ok(output) => needs_login(&String::from_utf8_lossy(&output.stderr)),
        Err(_) => false,
    }
}

fn forward_login_events(app: AppHandle, mut events: tauri::async_runtime::Receiver<CommandEvent>) {
    tauri::async_runtime::spawn(async move {
        while let Some(event) = events.recv().await {
            match event {
                CommandEvent::Stdout(line) => {
                    if let Some(url) = parse_sign_in_url(&String::from_utf8_lossy(&line)) {
                        let _ = open_login_window(&app, url);
                    }
                }
                CommandEvent::Terminated(payload) => {
                    finish_login(&app, payload.code == Some(EXIT_SUCCESS));
                    break;
                }
                _ => {}
            }
        }
    });
}

fn finish_login(app: &AppHandle, succeeded: bool) {
    app.state::<AuthSession>().child.locked().take();
    if let Some(window) = app.get_webview_window(WINDOW_LOGIN) {
        let _ = window.destroy();
    }
    publish(
        app,
        if succeeded {
            AuthState::Connected
        } else {
            AuthState::Failed
        },
    );
    if succeeded {
        let settings = settings::load(app);
        if settings.is_complete() {
            let _ = supervisor::restart(app, &settings);
        }
    }
}

fn open_login_window(app: &AppHandle, url: Url) -> Result<(), String> {
    WebviewWindowBuilder::new(app, WINDOW_LOGIN, WebviewUrl::External(url))
        .title(LOGIN_TITLE)
        .inner_size(LOGIN_WINDOW_WIDTH, LOGIN_WINDOW_HEIGHT)
        .build()
        .map(|_| ())
        .map_err(|error| error.to_string())
}

fn focus_login_window(app: &AppHandle) -> Result<(), String> {
    match app.get_webview_window(WINDOW_LOGIN) {
        Some(window) => window.set_focus().map_err(|error| error.to_string()),
        None => Ok(()),
    }
}

fn publish(app: &AppHandle, state: AuthState) {
    let _ = app.emit(EVENT_AUTH, state);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_sign_in_address_printed_by_the_cli() {
        let line = r#"{"signInUrl":"https://account.proton.me/desktop/login?app=drive#payload=x"}"#;
        let url = parse_sign_in_url(line).unwrap();
        assert_eq!(url.host_str(), Some("account.proton.me"));
        assert_eq!(url.fragment(), Some("payload=x"));
    }

    #[test]
    fn ignores_output_that_has_no_sign_in_address() {
        assert!(parse_sign_in_url("waiting for approval").is_none());
        assert!(parse_sign_in_url(r#"{"other":1}"#).is_none());
    }

    #[test]
    fn puts_the_no_op_opener_first_on_the_path() {
        let path = path_with_prefix(Path::new("/data/bin"), "/usr/bin:/bin");
        assert_eq!(path, "/data/bin:/usr/bin:/bin");
    }

    #[test]
    fn installs_an_executable_opener_that_does_nothing() {
        let directory = std::env::temp_dir().join(format!("opener-test-{}", std::process::id()));
        install_noop_opener(&directory).unwrap();
        let script = directory.join(OPENER_COMMAND);
        let status = std::process::Command::new(&script)
            .arg("https://x")
            .status()
            .unwrap();
        assert!(status.success());
        assert_eq!(fs::read_to_string(&script).unwrap(), OPENER_SCRIPT);
        fs::remove_dir_all(directory).unwrap();
    }

    #[test]
    fn recognises_the_logged_out_message_of_the_cli() {
        assert!(needs_login("You need to login first\n"));
    }

    #[test]
    fn other_cli_errors_do_not_start_a_login() {
        assert!(!needs_login(r#"Path "/probe" not supported"#));
        assert!(!needs_login(""));
    }
}
