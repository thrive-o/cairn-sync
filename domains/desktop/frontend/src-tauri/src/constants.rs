pub const WINDOW_DRIVE: &str = "drive";
pub const WINDOW_SETTINGS: &str = "settings";
pub const WINDOW_LOGIN: &str = "login";
pub const LOGIN_TITLE: &str = "Sign in to Proton Drive sync";
pub const LOGIN_WINDOW_WIDTH: f64 = 520.0;
pub const LOGIN_WINDOW_HEIGHT: f64 = 720.0;
pub const FIELD_SIGN_IN_URL: &str = "signInUrl";
pub const NOT_LOGGED_IN_MESSAGE: &str = "You need to login first";
pub const AUTH_LOGIN_ARGS: [&str; 3] = ["auth", "login", "--json"];
pub const LOGIN_PROBE_ARGS: [&str; 4] = ["filesystem", "list", "--json", "/login-probe"];
pub const EVENT_AUTH: &str = "auth-state";
pub const ENV_PATH: &str = "PATH";
pub const PATH_SEPARATOR: &str = ":";
pub const OPENER_COMMAND: &str = "xdg-open";
pub const OPENER_DIRECTORY: &str = "bin";
pub const OPENER_SCRIPT: &str = "#!/bin/sh\nexit 0\n";
pub const OPENER_MODE: u32 = 0o755;
pub const DRIVE_TITLE: &str = "Proton Drive Bridge";
pub const SETTINGS_TITLE: &str = "Proton Drive Bridge settings";
pub const SETTINGS_PAGE: &str = "settings/settings.html";
pub const WEBVIEW_SIDEBAR: &str = "sidebar";
pub const WEBVIEW_HEADER: &str = "header";
pub const WEBVIEW_CONTENT: &str = "content";
pub const BLOCKED_NAVIGATION_SCHEME: &str = "file";
pub const SIDEBAR_PAGE: &str = "sidebar/sidebar.html";
pub const HEADER_PAGE: &str = "header/header.html";
pub const SIDEBAR_WIDTH: f64 = 60.0;
pub const HEADER_HEIGHT: f64 = 44.0;
pub const DRIVE_WINDOW_WIDTH: f64 = 1200.0;
pub const DRIVE_WINDOW_HEIGHT: f64 = 800.0;
pub const SETTINGS_WINDOW_WIDTH: f64 = 600.0;
pub const SETTINGS_WINDOW_HEIGHT: f64 = 560.0;

pub const SETTINGS_FILE: &str = "settings.json";
pub const STATE_FILE: &str = "sync-state.json";

pub const CLI_BINARY: &str = "proton-drive";
pub const SYNC_BUNDLE: &str = "resources/sync.js";
pub const ENV_RUNTIME_MODE: &str = "BUN_BE_BUN";
pub const RUNTIME_MODE_ON: &str = "1";
pub const RUNTIME_RUN_ARGUMENT: &str = "run";
pub const EXIT_SUCCESS: i32 = 0;
pub const EXPECT_RUN: &str = "failed to run the application";
pub const EXPECT_DEFAULT_URL: &str = "the default app URL is valid";
pub const COMMAND_STOP: &[u8] = b"stop\n";
pub const COMMAND_SYNC_NOW: &[u8] = b"sync-now\n";

pub const ENV_LOCAL_FOLDER: &str = "PDS_LOCAL_FOLDER";
pub const ENV_REMOTE_FOLDER: &str = "PDS_REMOTE_FOLDER";
pub const ENV_STATE_FILE: &str = "PDS_STATE_FILE";
pub const ENV_CLI_PATH: &str = "PDS_CLI_PATH";

pub const EVENT_SYNC: &str = "sync-event";
pub const EVENT_LOG: &str = "sync-log";
pub const EVENT_STOPPED: &str = "sync-stopped";

pub const MENU_OPEN_DRIVE: &str = "open-drive";
pub const MENU_OPEN_LOCAL_FOLDER: &str = "open-local-folder";
pub const MENU_SETTINGS: &str = "settings";
pub const MENU_SYNC_NOW: &str = "sync-now";
pub const MENU_QUIT: &str = "quit";
pub const LABEL_OPEN_DRIVE: &str = "Open Proton Drive";
pub const LABEL_OPEN_LOCAL_FOLDER: &str = "Open synced folder";
pub const LABEL_SETTINGS: &str = "Sync settings";
pub const LABEL_SYNC_NOW: &str = "Sync now";
pub const LABEL_QUIT: &str = "Quit";

pub const ERROR_NOT_RUNNING: &str = "Sync is not running";
pub const ERROR_MISSING_FOLDERS: &str = "Choose both a local folder and a Proton Drive folder";

pub const EVENT_NAVIGATED: &str = "content-navigated";
pub const EVENT_BADGE: &str = "sync-badge";
pub const ERROR_UNKNOWN_APP: &str = "Unknown Proton app";

pub const TRAY_ID: &str = "main";
pub const TRAY_ICON: &[u8] = include_bytes!("../icons/tray.png");
pub const TOOLTIP_IDLE: &str = "Proton Drive Bridge";
pub const TOOLTIP_SYNCING: &str = "Proton Drive Bridge - syncing";
pub const TOOLTIP_SYNCED: &str = "Proton Drive Bridge - up to date";
pub const TOOLTIP_ERROR: &str = "Proton Drive Bridge - sync problem";

pub const EVENT_HISTORY: &str = "history-state";
pub const HISTORY_MENU_ID_PREFIX: &str = "history:";
pub const HISTORY_LABEL_MAX_CHARS: usize = 70;
pub const ERROR_NO_WINDOW: &str = "The Proton window is not open";
pub const DROP_CHUNK_BYTES: usize = 1024 * 1024;
pub const DROP_BRIDGE_GLOBAL: &str = "__driveBridgeDrop";
pub const BRIDGE_ENTER: &str = "enter";
pub const BRIDGE_OVER: &str = "over";
pub const BRIDGE_LEAVE: &str = "leave";
pub const BRIDGE_DROP: &str = "drop";
pub const BRIDGE_BEGIN: &str = "begin";
pub const BRIDGE_CHUNK: &str = "chunk";
pub const BRIDGE_END: &str = "end";
pub const ZERO_BYTE: u8 = 0;
pub const DEFAULT_SCALE_FACTOR: f64 = 1.0;
