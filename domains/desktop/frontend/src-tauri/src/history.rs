use crate::apps;
use crate::constants::HISTORY_LABEL_MAX_CHARS;
use serde::Serialize;
use tauri::Url;

const ELLIPSIS: &str = "…";
const TITLE_SEPARATOR: &str = " - ";

#[derive(Serialize, Clone, Copy, PartialEq, Eq, Debug, Default)]
#[serde(rename_all = "camelCase")]
pub struct HistoryState {
    pub can_go_back: bool,
    pub can_go_forward: bool,
    pub has_history: bool,
}

#[derive(Clone, PartialEq, Eq, Debug)]
pub struct HistoryItem {
    pub uri: String,
    pub title: Option<String>,
}

#[derive(Clone, PartialEq, Eq, Debug, Default)]
pub struct HistorySnapshot {
    pub items: Vec<HistoryItem>,
    pub current: usize,
}

#[derive(Clone, PartialEq, Eq, Debug)]
pub struct MenuItem {
    pub offset: i32,
    pub label: String,
    pub is_current: bool,
}

impl HistorySnapshot {
    pub fn state(&self) -> HistoryState {
        HistoryState {
            can_go_back: self.current > 0,
            can_go_forward: self.current + 1 < self.items.len(),
            has_history: self.items.len() > 1,
        }
    }

    pub fn menu_items(&self) -> Vec<MenuItem> {
        self.items
            .iter()
            .enumerate()
            .rev()
            .map(|(position, item)| MenuItem {
                offset: position as i32 - self.current as i32,
                label: label_for(item),
                is_current: position == self.current,
            })
            .collect()
    }
}

fn label_for(item: &HistoryItem) -> String {
    let place = place_of(&item.uri);
    let label = match item
        .title
        .as_deref()
        .map(str::trim)
        .filter(|text| !text.is_empty())
    {
        Some(title) => format!("{title}{TITLE_SEPARATOR}{place}"),
        None => place,
    };
    shorten(&label)
}

fn place_of(uri: &str) -> String {
    let Ok(parsed) = uri.parse::<Url>() else {
        return uri.to_string();
    };
    let Some(host) = parsed.host_str() else {
        return uri.to_string();
    };
    let app = apps::title_for_host(host);
    let path = parsed.path().trim_matches('/');
    if path.is_empty() {
        app
    } else {
        format!("{app} /{path}")
    }
}

fn shorten(text: &str) -> String {
    if text.chars().count() <= HISTORY_LABEL_MAX_CHARS {
        return text.to_string();
    }
    let kept: String = text.chars().take(HISTORY_LABEL_MAX_CHARS - 1).collect();
    format!("{kept}{ELLIPSIS}")
}

#[cfg(test)]
mod tests {
    use super::*;

    const DRIVE: &str = "https://drive.proton.me/";
    const FOLDER: &str = "https://drive.proton.me/folder/abc";
    const DOCS: &str = "https://docs.proton.me/";

    fn snapshot(current: usize, uris: &[&str]) -> HistorySnapshot {
        let items = uris
            .iter()
            .map(|uri| HistoryItem {
                uri: uri.to_string(),
                title: None,
            })
            .collect();
        HistorySnapshot { items, current }
    }

    #[test]
    fn an_empty_history_enables_nothing() {
        assert_eq!(HistorySnapshot::default().state(), HistoryState::default());
    }

    #[test]
    fn a_single_page_has_nothing_to_go_back_or_forward_to() {
        let state = snapshot(0, &[DRIVE]).state();
        assert!(!state.can_go_back && !state.can_go_forward && !state.has_history);
    }

    #[test]
    fn the_newest_page_can_go_back_but_not_forward() {
        let state = snapshot(2, &[DRIVE, FOLDER, DOCS]).state();
        assert!(state.can_go_back && !state.can_go_forward && state.has_history);
    }

    #[test]
    fn a_page_in_the_middle_can_go_both_ways() {
        let state = snapshot(1, &[DRIVE, FOLDER, DOCS]).state();
        assert!(state.can_go_back && state.can_go_forward);
    }

    #[test]
    fn the_oldest_page_can_only_go_forward() {
        let state = snapshot(0, &[DRIVE, FOLDER]).state();
        assert!(!state.can_go_back && state.can_go_forward);
    }

    #[test]
    fn the_menu_lists_the_newest_page_first_with_offsets_relative_to_the_current_one() {
        let items = snapshot(1, &[DRIVE, FOLDER, DOCS]).menu_items();
        let offsets: Vec<i32> = items.iter().map(|item| item.offset).collect();
        assert_eq!(offsets, vec![1, 0, -1]);
    }

    #[test]
    fn the_menu_marks_only_the_current_page() {
        let items = snapshot(1, &[DRIVE, FOLDER, DOCS]).menu_items();
        let current: Vec<bool> = items.iter().map(|item| item.is_current).collect();
        assert_eq!(current, vec![false, true, false]);
    }

    #[test]
    fn labels_name_the_app_and_path_and_prefix_the_page_title_when_known() {
        let mut shot = snapshot(1, &[DRIVE, FOLDER]);
        shot.items[1].title = Some("My folder".to_string());
        let labels: Vec<String> = shot
            .menu_items()
            .into_iter()
            .map(|item| item.label)
            .collect();
        assert_eq!(labels, vec!["My folder - Drive /folder/abc", "Drive"]);
    }

    #[test]
    fn blank_titles_are_ignored() {
        let mut shot = snapshot(0, &[DOCS]);
        shot.items[0].title = Some("   ".to_string());
        assert_eq!(shot.menu_items()[0].label, "Docs");
    }

    #[test]
    fn addresses_that_are_not_urls_are_shown_as_they_are() {
        assert_eq!(
            snapshot(0, &["about:blank"]).menu_items()[0].label,
            "about:blank"
        );
    }

    #[test]
    fn long_labels_are_shortened_with_an_ellipsis() {
        let long = format!("https://drive.proton.me/{}", "x".repeat(200));
        let label = &snapshot(0, &[&long]).menu_items()[0].label;
        assert_eq!(label.chars().count(), HISTORY_LABEL_MAX_CHARS);
        assert!(label.ends_with('…'));
    }
}
