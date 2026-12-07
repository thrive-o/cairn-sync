use serde::Serialize;

const EVENT_CYCLE_STARTED: &str = "cycle-started";
const EVENT_CYCLE_COMPLETED: &str = "cycle-completed";
const EVENT_CYCLE_FAILED: &str = "cycle-failed";
const EVENT_ACTION_FAILED: &str = "action-failed";
const EVENT_AUTH_REQUIRED: &str = "auth-required";
const FIELD_TYPE: &str = "type";

#[derive(Serialize, Clone, Copy, PartialEq, Eq, Debug, Default)]
#[serde(rename_all = "lowercase")]
pub enum SyncBadge {
    #[default]
    Idle,
    Syncing,
    Synced,
    Error,
}

#[derive(Default)]
pub struct BadgeTracker {
    cycle_had_failure: bool,
}

impl BadgeTracker {
    pub fn observe(&mut self, line: &str) -> Option<SyncBadge> {
        let event_type = event_type_of(line)?;
        match event_type.as_str() {
            EVENT_CYCLE_STARTED => {
                self.cycle_had_failure = false;
                Some(SyncBadge::Syncing)
            }
            EVENT_ACTION_FAILED => {
                self.cycle_had_failure = true;
                None
            }
            EVENT_CYCLE_COMPLETED if self.cycle_had_failure => Some(SyncBadge::Error),
            EVENT_CYCLE_COMPLETED => Some(SyncBadge::Synced),
            EVENT_CYCLE_FAILED => Some(SyncBadge::Error),
            _ => None,
        }
    }
}

pub fn is_auth_required(line: &str) -> bool {
    event_type_of(line).as_deref() == Some(EVENT_AUTH_REQUIRED)
}

fn event_type_of(line: &str) -> Option<String> {
    let value: serde_json::Value = serde_json::from_str(line).ok()?;
    value.get(FIELD_TYPE)?.as_str().map(str::to_string)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn observe_all(lines: &[&str]) -> Vec<Option<SyncBadge>> {
        let mut tracker = BadgeTracker::default();
        lines.iter().map(|line| tracker.observe(line)).collect()
    }

    #[test]
    fn recognises_the_event_that_asks_for_a_login() {
        assert!(is_auth_required(r#"{"type":"auth-required"}"#));
        assert!(!is_auth_required(r#"{"type":"cycle-failed"}"#));
        assert!(!is_auth_required("plain log"));
    }

    #[test]
    fn a_clean_cycle_goes_from_syncing_to_synced() {
        let badges = observe_all(&[
            r#"{"type":"cycle-started"}"#,
            r#"{"type":"cycle-completed"}"#,
        ]);
        assert_eq!(
            badges,
            vec![Some(SyncBadge::Syncing), Some(SyncBadge::Synced)]
        );
    }

    #[test]
    fn a_failed_action_makes_the_cycle_end_in_error() {
        let badges = observe_all(&[
            r#"{"type":"cycle-started"}"#,
            r#"{"type":"action-failed"}"#,
            r#"{"type":"cycle-completed"}"#,
        ]);
        assert_eq!(badges.last().unwrap(), &Some(SyncBadge::Error));
    }

    #[test]
    fn a_new_cycle_forgets_the_previous_failure() {
        let badges = observe_all(&[
            r#"{"type":"action-failed"}"#,
            r#"{"type":"cycle-started"}"#,
            r#"{"type":"cycle-completed"}"#,
        ]);
        assert_eq!(badges.last().unwrap(), &Some(SyncBadge::Synced));
    }

    #[test]
    fn a_failed_cycle_is_an_error() {
        assert_eq!(
            observe_all(&[r#"{"type":"cycle-failed"}"#]),
            vec![Some(SyncBadge::Error)]
        );
    }

    #[test]
    fn lines_that_are_not_engine_events_change_nothing() {
        assert_eq!(
            observe_all(&["plain text", r#"{"other":1}"#]),
            vec![None, None]
        );
    }
}
