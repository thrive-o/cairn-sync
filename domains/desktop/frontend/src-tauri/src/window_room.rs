use crate::windows;
use gtk::glib;
use gtk::prelude::*;
use gtk::Fixed;
use tauri::{AppHandle, LogicalSize, Manager};

pub fn follow(app: &AppHandle, window_label: &str) -> tauri::Result<()> {
    let Some(window) = app.get_window(window_label) else {
        return Ok(());
    };
    let Some(container) = webview_container(&window)? else {
        return Ok(());
    };
    let handle = app.clone();
    container.connect_size_allocate(move |_, allocation| {
        let room = LogicalSize::new(allocation.width() as f64, allocation.height() as f64);
        layout_after_allocation(&handle, room);
    });
    container.queue_resize();
    Ok(())
}

fn webview_container(window: &tauri::Window) -> tauri::Result<Option<Fixed>> {
    let children = window.default_vbox()?.children();
    Ok(children
        .into_iter()
        .filter_map(|child| child.downcast::<Fixed>().ok())
        .last())
}

fn layout_after_allocation(app: &AppHandle, room: LogicalSize<f64>) {
    let handle = app.clone();
    glib::idle_add_local_once(move || {
        let _ = windows::layout_drive(&handle, room);
    });
}
