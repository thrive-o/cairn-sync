use serde::Serialize;

#[derive(Serialize, Clone, Copy, Debug)]
pub struct ProtonApp {
    pub id: &'static str,
    pub name: &'static str,
    pub url: &'static str,
    pub host: &'static str,
}

macro_rules! proton_app {
    ($id:literal, $name:literal, $host:literal) => {
        ProtonApp {
            id: $id,
            name: $name,
            url: concat!("https://", $host),
            host: $host,
        }
    };
}

pub const ACCOUNT_HOST: &str = "account.proton.me";
pub const ACCOUNT_TITLE: &str = "Proton Account";

pub const APPS: &[ProtonApp] = &[
    proton_app!("drive", "Drive", "drive.proton.me"),
    proton_app!("docs", "Docs", "docs.proton.me"),
    proton_app!("sheets", "Sheets", "sheets.proton.me"),
    proton_app!("mail", "Mail", "mail.proton.me"),
    proton_app!("calendar", "Calendar", "calendar.proton.me"),
    proton_app!("pass", "Pass", "pass.proton.me"),
    proton_app!("wallet", "Wallet", "wallet.proton.me"),
];

pub fn default_app() -> &'static ProtonApp {
    &APPS[0]
}

pub fn find_by_id(id: &str) -> Option<&'static ProtonApp> {
    APPS.iter().find(|app| app.id == id)
}

pub fn find_by_host(host: &str) -> Option<&'static ProtonApp> {
    APPS.iter().find(|app| app.host == host)
}

pub fn title_for_host(host: &str) -> String {
    if let Some(app) = find_by_host(host) {
        return app.name.to_string();
    }
    if host == ACCOUNT_HOST {
        return ACCOUNT_TITLE.to_string();
    }
    host.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_an_app_by_id_and_by_host() {
        assert_eq!(find_by_id("sheets").unwrap().host, "sheets.proton.me");
        assert_eq!(find_by_host("docs.proton.me").unwrap().id, "docs");
        assert!(find_by_id("unknown").is_none());
    }

    #[test]
    fn every_app_url_points_at_its_own_host() {
        for app in APPS {
            assert_eq!(app.url, format!("https://{}", app.host));
        }
    }

    #[test]
    fn ids_and_hosts_are_unique() {
        for (index, app) in APPS.iter().enumerate() {
            assert!(APPS[index + 1..]
                .iter()
                .all(|other| other.id != app.id && other.host != app.host));
        }
    }

    #[test]
    fn titles_name_apps_the_account_page_and_fall_back_to_the_host() {
        assert_eq!(title_for_host("drive.proton.me"), "Drive");
        assert_eq!(title_for_host("account.proton.me"), "Proton Account");
        assert_eq!(title_for_host("example.org"), "example.org");
    }

    #[test]
    fn drive_is_the_default_app() {
        assert_eq!(default_app().id, "drive");
    }
}
