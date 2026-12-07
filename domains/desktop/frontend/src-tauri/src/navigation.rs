use crate::apps;
use crate::auth;
use crate::constants::*;
use crate::history_webkit;
use crate::locking::Locked;
use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Url, Webview};

#[derive(Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct NavigationState {
    pub url: String,
    pub app_id: Option<String>,
    pub title: String,
}

#[derive(Default)]
pub struct NavigationMemory(Mutex<Option<NavigationState>>);

pub fn announce(app: &AppHandle, url: &Url) {
    let state = describe(url);
    *app.state::<NavigationMemory>().0.locked() = Some(state.clone());
    let signed_in_area = apps::find_by_host(url.host_str().unwrap_or_default()).is_some();
    let _ = app.emit(EVENT_NAVIGATED, state);
    if signed_in_area {
        auth::check_once_after_web_login(app);
    }
}

pub fn current(app: &AppHandle) -> NavigationState {
    let remembered = app.state::<NavigationMemory>().0.locked().clone();
    remembered.unwrap_or_else(|| describe(&default_url()))
}

pub fn navigate_to_app(app: &AppHandle, app_id: &str) -> Result<(), String> {
    let target = apps::find_by_id(app_id).ok_or(ERROR_UNKNOWN_APP)?;
    let url = target
        .url
        .parse::<Url>()
        .map_err(|error| error.to_string())?;
    content_webview(app)?
        .navigate(url)
        .map_err(|error| error.to_string())
}

pub fn go_back(app: &AppHandle) -> Result<(), String> {
    history_webkit::go_back(app);
    Ok(())
}

pub fn go_forward(app: &AppHandle) -> Result<(), String> {
    history_webkit::go_forward(app);
    Ok(())
}

pub fn default_url() -> Url {
    apps::default_app().url.parse().expect(EXPECT_DEFAULT_URL)
}

fn describe(url: &Url) -> NavigationState {
    let host = url.host_str().unwrap_or_default();
    NavigationState {
        url: url.to_string(),
        app_id: apps::find_by_host(host).map(|app| app.id.to_string()),
        title: apps::title_for_host(host),
    }
}

fn content_webview(app: &AppHandle) -> Result<Webview, String> {
    app.get_webview(WEBVIEW_CONTENT)
        .ok_or_else(|| ERROR_NO_WINDOW.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn describes_a_known_app_url() {
        let state = describe(&"https://docs.proton.me/some/path".parse().unwrap());
        assert_eq!(state.app_id.as_deref(), Some("docs"));
        assert_eq!(state.title, "Docs");
    }

    #[test]
    fn describes_the_account_page_without_an_app_id() {
        let state = describe(&"https://account.proton.me/login".parse().unwrap());
        assert_eq!(state.app_id, None);
        assert_eq!(state.title, "Proton Account");
    }

    #[test]
    fn the_default_url_is_drive() {
        assert_eq!(describe(&default_url()).app_id.as_deref(), Some("drive"));
    }
}
