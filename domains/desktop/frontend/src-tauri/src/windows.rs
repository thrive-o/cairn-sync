use crate::constants::*;
use crate::{drop_guard, file_drop, history_webkit, navigation, window_room};
use tauri::webview::{PageLoadEvent, WebviewBuilder};
use tauri::window::WindowBuilder;
use tauri::{AppHandle, LogicalPosition, LogicalSize, Manager, WebviewUrl, WebviewWindowBuilder};

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, PartialEq)]
pub struct DriveLayout {
    pub sidebar: Rect,
    pub header: Rect,
    pub content: Rect,
}

pub fn open_drive(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_window(WINDOW_DRIVE) {
        window.show()?;
        return window.set_focus();
    }
    let window = WindowBuilder::new(app, WINDOW_DRIVE)
        .title(DRIVE_TITLE)
        .inner_size(DRIVE_WINDOW_WIDTH, DRIVE_WINDOW_HEIGHT)
        .build()?;
    let layout = drive_layout(DRIVE_WINDOW_WIDTH, DRIVE_WINDOW_HEIGHT);
    add_webview(&window, sidebar_webview(), layout.sidebar)?;
    add_webview(&window, header_webview(), layout.header)?;
    add_webview(&window, content_webview(app), layout.content)?;
    file_drop::attach(app);
    history_webkit::attach(app);
    window_room::follow(app, WINDOW_DRIVE)
}

pub fn layout_drive(app: &AppHandle, size: LogicalSize<f64>) -> tauri::Result<()> {
    let layout = drive_layout(size.width, size.height);
    place(app, WEBVIEW_SIDEBAR, layout.sidebar)?;
    place(app, WEBVIEW_HEADER, layout.header)?;
    place(app, WEBVIEW_CONTENT, layout.content)
}

pub fn open_settings(app: &AppHandle) -> tauri::Result<()> {
    if let Some(window) = app.get_webview_window(WINDOW_SETTINGS) {
        window.show()?;
        return window.set_focus();
    }
    WebviewWindowBuilder::new(app, WINDOW_SETTINGS, WebviewUrl::App(SETTINGS_PAGE.into()))
        .title(SETTINGS_TITLE)
        .inner_size(SETTINGS_WINDOW_WIDTH, SETTINGS_WINDOW_HEIGHT)
        .build()?;
    Ok(())
}

pub fn drive_layout(width: f64, height: f64) -> DriveLayout {
    let content_width = (width - SIDEBAR_WIDTH).max(0.0);
    let content_height = (height - HEADER_HEIGHT).max(0.0);
    DriveLayout {
        sidebar: Rect {
            x: 0.0,
            y: 0.0,
            width: SIDEBAR_WIDTH,
            height,
        },
        header: Rect {
            x: SIDEBAR_WIDTH,
            y: 0.0,
            width: content_width,
            height: HEADER_HEIGHT,
        },
        content: Rect {
            x: SIDEBAR_WIDTH,
            y: HEADER_HEIGHT,
            width: content_width,
            height: content_height,
        },
    }
}

fn sidebar_webview() -> WebviewBuilder<tauri::Wry> {
    WebviewBuilder::new(WEBVIEW_SIDEBAR, WebviewUrl::App(SIDEBAR_PAGE.into()))
}

fn header_webview() -> WebviewBuilder<tauri::Wry> {
    WebviewBuilder::new(WEBVIEW_HEADER, WebviewUrl::App(HEADER_PAGE.into()))
}

fn content_webview(app: &AppHandle) -> WebviewBuilder<tauri::Wry> {
    let announcer = app.clone();
    WebviewBuilder::new(
        WEBVIEW_CONTENT,
        WebviewUrl::External(navigation::default_url()),
    )
    .initialization_script(file_drop::BRIDGE_SCRIPT)
    .on_navigation(drop_guard::allows_navigation)
    .on_page_load(move |_webview, payload| {
        if matches!(payload.event(), PageLoadEvent::Finished) {
            navigation::announce(&announcer, payload.url());
        }
    })
}

fn add_webview(
    window: &tauri::Window,
    builder: WebviewBuilder<tauri::Wry>,
    rect: Rect,
) -> tauri::Result<()> {
    window.add_child(
        builder,
        LogicalPosition::new(rect.x, rect.y),
        LogicalSize::new(rect.width, rect.height),
    )?;
    Ok(())
}

fn place(app: &AppHandle, label: &str, rect: Rect) -> tauri::Result<()> {
    if let Some(webview) = app.get_webview(label) {
        webview.set_position(LogicalPosition::new(rect.x, rect.y))?;
        webview.set_size(LogicalSize::new(rect.width, rect.height))?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_sidebar_takes_the_full_height_on_the_left() {
        let layout = drive_layout(1200.0, 800.0);
        assert_eq!(
            layout.sidebar,
            Rect {
                x: 0.0,
                y: 0.0,
                width: SIDEBAR_WIDTH,
                height: 800.0
            }
        );
    }

    #[test]
    fn the_header_sits_above_the_content_next_to_the_sidebar() {
        let layout = drive_layout(1200.0, 800.0);
        assert_eq!(layout.header.x, SIDEBAR_WIDTH);
        assert_eq!(layout.header.height, HEADER_HEIGHT);
        assert_eq!(layout.content.y, HEADER_HEIGHT);
        assert_eq!(layout.header.width, layout.content.width);
    }

    #[test]
    fn the_content_fills_the_remaining_area() {
        let layout = drive_layout(1200.0, 800.0);
        assert_eq!(layout.content.width, 1200.0 - SIDEBAR_WIDTH);
        assert_eq!(layout.content.height, 800.0 - HEADER_HEIGHT);
    }

    #[test]
    fn a_tiny_window_never_produces_negative_sizes() {
        let layout = drive_layout(10.0, 10.0);
        assert_eq!(layout.content.width, 0.0);
        assert_eq!(layout.content.height, 0.0);
    }
}
