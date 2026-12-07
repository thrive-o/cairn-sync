use crate::constants::*;
use crate::history::{HistorySnapshot, HistoryState};
use crate::locking::Locked;
use std::sync::Mutex;
use tauri::menu::{CheckMenuItem, ContextMenu, Menu, MenuEvent};
use tauri::{AppHandle, Emitter, LogicalPosition, Manager};

#[derive(Default)]
pub struct HistoryStore(Mutex<HistorySnapshot>);

pub fn publish(app: &AppHandle, snapshot: HistorySnapshot) {
    let state = snapshot.state();
    let store = app.state::<HistoryStore>();
    let previous = {
        let mut stored = store.0.locked();
        let previous = stored.state();
        *stored = snapshot;
        previous
    };
    if state != previous {
        let _ = app.emit(EVENT_HISTORY, state);
    }
}

pub fn current_state(app: &AppHandle) -> HistoryState {
    app.state::<HistoryStore>().0.locked().state()
}

pub fn show_menu(app: &AppHandle, x: f64, y: f64) -> Result<(), String> {
    let window = app.get_window(WINDOW_DRIVE).ok_or(ERROR_NO_WINDOW)?;
    let items = app.state::<HistoryStore>().0.locked().menu_items();
    if items.is_empty() {
        return Ok(());
    }
    let menu = Menu::new(app).map_err(|error| error.to_string())?;
    for item in items {
        let id = format!("{HISTORY_MENU_ID_PREFIX}{}", item.offset);
        let entry =
            CheckMenuItem::with_id(app, id, item.label, true, item.is_current, None::<&str>)
                .map_err(|error| error.to_string())?;
        menu.append(&entry).map_err(|error| error.to_string())?;
    }
    menu.popup_at(window, LogicalPosition::new(x + SIDEBAR_WIDTH, y))
        .map_err(|error| error.to_string())
}

pub fn menu_offset(event: &MenuEvent) -> Option<i32> {
    offset_of(event.id().as_ref())
}

fn offset_of(menu_id: &str) -> Option<i32> {
    menu_id.strip_prefix(HISTORY_MENU_ID_PREFIX)?.parse().ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_negative_zero_and_positive_offsets_from_menu_ids() {
        assert_eq!(offset_of("history:-2"), Some(-2));
        assert_eq!(offset_of("history:0"), Some(0));
        assert_eq!(offset_of("history:3"), Some(3));
    }

    #[test]
    fn ignores_menu_ids_that_are_not_history_entries() {
        assert_eq!(offset_of("quit"), None);
        assert_eq!(offset_of("history:abc"), None);
    }
}
