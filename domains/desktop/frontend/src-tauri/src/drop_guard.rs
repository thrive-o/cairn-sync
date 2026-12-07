use crate::constants::BLOCKED_NAVIGATION_SCHEME;
use tauri::Url;

pub fn allows_navigation(url: &Url) -> bool {
    url.scheme() != BLOCKED_NAVIGATION_SCHEME
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_dropped_local_file_is_not_opened_in_the_view() {
        assert!(!allows_navigation(&parse("file:///home/user/photo.png")));
    }

    #[test]
    fn proton_pages_can_be_opened() {
        assert!(allows_navigation(&parse("https://drive.proton.me/")));
    }

    fn parse(text: &str) -> Url {
        text.parse().unwrap()
    }
}
