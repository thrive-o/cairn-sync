use crate::constants::OPENER_COMMAND;
use crate::settings::{self, Settings};
use crate::windows;
use std::process::Command;
use tauri::AppHandle;

pub fn open(app: &AppHandle) {
    let settings = settings::load(app);
    match folder_to_open(&settings) {
        Some(folder) => {
            let _ = Command::new(OPENER_COMMAND).arg(folder).spawn();
        }
        None => {
            let _ = windows::open_settings(app);
        }
    }
}

fn folder_to_open(settings: &Settings) -> Option<&str> {
    let folder = settings.local_folder.trim();
    (!folder.is_empty()).then_some(folder)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn settings_with(local_folder: &str) -> Settings {
        Settings {
            local_folder: local_folder.to_string(),
            remote_folder: String::new(),
        }
    }

    #[test]
    fn opens_the_configured_local_folder() {
        assert_eq!(
            folder_to_open(&settings_with(" /home/me/Drive ")),
            Some("/home/me/Drive")
        );
    }

    #[test]
    fn has_nothing_to_open_without_a_local_folder() {
        assert_eq!(folder_to_open(&settings_with("  ")), None);
    }
}
