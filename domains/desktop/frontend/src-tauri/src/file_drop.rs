use crate::constants::*;
use base64::engine::general_purpose::STANDARD;
use base64::Engine;
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, DragDropEvent, Manager, PhysicalPosition, Webview, WebviewEvent};

pub const BRIDGE_SCRIPT: &str = include_str!("file_drop_bridge.js");

pub fn attach(app: &AppHandle) {
    let Some(webview) = app.get_webview(WEBVIEW_CONTENT) else {
        return;
    };
    let target = webview.clone();
    webview.on_webview_event(move |event| {
        let WebviewEvent::DragDrop(drag) = event else {
            return;
        };
        forward(&target, drag);
    });
}

fn forward(webview: &Webview, event: &DragDropEvent) {
    match event {
        DragDropEvent::Enter { paths, position } => {
            let names = json(&file_names(paths));
            run(webview, BRIDGE_ENTER, vec![names, point(webview, position)]);
        }
        DragDropEvent::Over { position } => {
            run(webview, BRIDGE_OVER, vec![point(webview, position)])
        }
        DragDropEvent::Leave => leave(webview),
        DragDropEvent::Drop { paths, position } => {
            let position = point(webview, position);
            let webview = webview.clone();
            let paths = paths.clone();
            std::thread::spawn(move || deliver(&webview, &paths, &position));
        }
        _ => {}
    }
}

fn deliver(webview: &Webview, paths: &[PathBuf], position: &str) {
    for path in paths.iter().filter(|path| path.is_file()) {
        if stream_file(webview, path).is_err() {
            leave(webview);
            return;
        }
    }
    run(webview, BRIDGE_DROP, vec![position.to_string()]);
}

fn stream_file(webview: &Webview, path: &Path) -> std::io::Result<()> {
    let mut file = File::open(path)?;
    run(webview, BRIDGE_BEGIN, vec![json(&file_name(path))]);
    let mut buffer = vec![ZERO_BYTE; DROP_CHUNK_BYTES];
    loop {
        let read = file.read(&mut buffer)?;
        if read == 0 {
            break;
        }
        let chunk = json(&STANDARD.encode(&buffer[..read]));
        run(webview, BRIDGE_CHUNK, vec![chunk]);
    }
    run(webview, BRIDGE_END, vec![]);
    Ok(())
}

fn leave(webview: &Webview) {
    run(webview, BRIDGE_LEAVE, vec![]);
}

fn run(webview: &Webview, method: &str, arguments: Vec<String>) {
    let _ = webview.eval(call_script(method, &arguments));
}

pub fn call_script(method: &str, arguments: &[String]) -> String {
    format!(
        "window.{}&&window.{}.{}({});",
        DROP_BRIDGE_GLOBAL,
        DROP_BRIDGE_GLOBAL,
        method,
        arguments.join(",")
    )
}

fn point(webview: &Webview, position: &PhysicalPosition<f64>) -> String {
    let scale = webview
        .window()
        .scale_factor()
        .unwrap_or(DEFAULT_SCALE_FACTOR);
    format!("{x},{y}", x = position.x / scale, y = position.y / scale)
}

fn file_names(paths: &[PathBuf]) -> Vec<String> {
    paths
        .iter()
        .filter(|path| path.is_file())
        .map(|path| file_name(path))
        .collect()
}

fn file_name(path: &Path) -> String {
    path.file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default()
}

fn json<T: serde::Serialize>(value: &T) -> String {
    serde_json::to_string(value).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_call_is_guarded_against_a_page_without_the_bridge() {
        let script = call_script(BRIDGE_OVER, &["10".into(), "20".into()]);
        assert_eq!(
            script,
            "window.__driveBridgeDrop&&window.__driveBridgeDrop.over(10,20);"
        );
    }

    #[test]
    fn the_page_bridge_exposes_every_method_the_shell_calls() {
        let methods = [
            BRIDGE_ENTER,
            BRIDGE_OVER,
            BRIDGE_LEAVE,
            BRIDGE_DROP,
            BRIDGE_BEGIN,
            BRIDGE_CHUNK,
            BRIDGE_END,
        ];
        assert!(BRIDGE_SCRIPT.contains(DROP_BRIDGE_GLOBAL));
        for method in methods {
            assert!(
                BRIDGE_SCRIPT.contains(&format!("{method}("))
                    || BRIDGE_SCRIPT.contains(&format!("{method}:"))
            );
        }
    }

    #[test]
    fn only_the_file_name_is_sent_to_the_page() {
        assert_eq!(file_name(Path::new("/home/user/notes.txt")), "notes.txt");
    }

    #[test]
    fn directories_are_not_announced_as_files() {
        assert!(file_names(&[PathBuf::from("/")]).is_empty());
    }
}
