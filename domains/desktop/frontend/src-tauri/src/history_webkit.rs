use crate::constants::*;
use crate::history::{HistoryItem, HistorySnapshot};
use crate::history_runtime;
use tauri::menu::MenuEvent;
use tauri::{AppHandle, Manager};
use webkit2gtk::{BackForwardListExt, BackForwardListItemExt, LoadEvent, WebView, WebViewExt};

pub fn attach(app: &AppHandle) {
    let handle = app.clone();
    run_on_content(app, move |view| {
        let on_load = handle.clone();
        view.connect_load_changed(move |view, event| {
            if !matches!(event, LoadEvent::Started | LoadEvent::Redirected) {
                history_runtime::publish(&on_load, snapshot_of(view));
            }
        });
        let on_uri = handle.clone();
        view.connect_uri_notify(move |view| history_runtime::publish(&on_uri, snapshot_of(view)));
        let on_title = handle.clone();
        view.connect_title_notify(move |view| {
            history_runtime::publish(&on_title, snapshot_of(view));
        });
        history_runtime::publish(&handle, snapshot_of(view));
    });
}

pub fn handle_menu_event(app: &AppHandle, event: MenuEvent) {
    if let Some(offset) = history_runtime::menu_offset(&event) {
        go_to_offset(app, offset);
    }
}

pub fn go_back(app: &AppHandle) {
    run_on_content(app, |view| view.go_back());
}

pub fn go_forward(app: &AppHandle) {
    run_on_content(app, |view| view.go_forward());
}

pub fn go_to_offset(app: &AppHandle, offset: i32) {
    run_on_content(app, move |view| {
        let item = view
            .back_forward_list()
            .and_then(|list| list.nth_item(offset));
        if let Some(item) = item {
            view.go_to_back_forward_list_item(&item);
        }
    });
}

fn run_on_content<F>(app: &AppHandle, action: F)
where
    F: FnOnce(&WebView) + Send + 'static,
{
    if let Some(webview) = app.get_webview(WEBVIEW_CONTENT) {
        let _ = webview.with_webview(move |platform| action(&platform.inner()));
    }
}

fn snapshot_of(view: &WebView) -> HistorySnapshot {
    let Some(list) = view.back_forward_list() else {
        return HistorySnapshot::default();
    };
    let current = list.back_list().len();
    let items = (0..list.length() as i32)
        .filter_map(|position| list.nth_item(position - current as i32))
        .map(|item| HistoryItem {
            uri: item.uri().map(|text| text.to_string()).unwrap_or_default(),
            title: item.title().map(|text| text.to_string()),
        })
        .collect();
    HistorySnapshot { items, current }
}
