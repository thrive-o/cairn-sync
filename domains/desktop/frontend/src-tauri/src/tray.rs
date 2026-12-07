use crate::constants::*;
use crate::sync_badge::SyncBadge;
use crate::{local_folder, supervisor, tray_badge, windows};
use tauri::image::Image;
use tauri::menu::{Menu, MenuEvent, MenuItem};
use tauri::tray::TrayIconBuilder;
use tauri::AppHandle;

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let menu = Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, MENU_OPEN_DRIVE, LABEL_OPEN_DRIVE, true, None::<&str>)?,
            &MenuItem::with_id(
                app,
                MENU_OPEN_LOCAL_FOLDER,
                LABEL_OPEN_LOCAL_FOLDER,
                true,
                None::<&str>,
            )?,
            &MenuItem::with_id(app, MENU_SETTINGS, LABEL_SETTINGS, true, None::<&str>)?,
            &MenuItem::with_id(app, MENU_SYNC_NOW, LABEL_SYNC_NOW, true, None::<&str>)?,
            &MenuItem::with_id(app, MENU_QUIT, LABEL_QUIT, true, None::<&str>)?,
        ],
    )?;
    TrayIconBuilder::with_id(TRAY_ID)
        .menu(&menu)
        .icon(icon_for(SyncBadge::Idle)?)
        .tooltip(tooltip_for(SyncBadge::Idle))
        .on_menu_event(handle_menu_event)
        .build(app)?;
    Ok(())
}

pub fn set_badge(app: &AppHandle, badge: SyncBadge) {
    let Some(tray) = app.tray_by_id(TRAY_ID) else {
        return;
    };
    if let Ok(icon) = icon_for(badge) {
        let _ = tray.set_icon(Some(icon));
    }
    let _ = tray.set_tooltip(Some(tooltip_for(badge)));
}

fn handle_menu_event(app: &AppHandle, event: MenuEvent) {
    match event.id().as_ref() {
        MENU_OPEN_DRIVE => {
            let _ = windows::open_drive(app);
        }
        MENU_OPEN_LOCAL_FOLDER => local_folder::open(app),
        MENU_SETTINGS => {
            let _ = windows::open_settings(app);
        }
        MENU_SYNC_NOW => {
            let _ = supervisor::sync_now(app);
        }
        MENU_QUIT => {
            supervisor::stop(app);
            app.exit(EXIT_SUCCESS);
        }
        _ => {}
    }
}

fn icon_for(badge: SyncBadge) -> tauri::Result<Image<'static>> {
    let base = Image::from_bytes(TRAY_ICON)?;
    let pixels = tray_badge::compose(base.rgba(), base.width(), base.height(), badge);
    Ok(Image::new_owned(pixels, base.width(), base.height()))
}

fn tooltip_for(badge: SyncBadge) -> &'static str {
    match badge {
        SyncBadge::Idle => TOOLTIP_IDLE,
        SyncBadge::Syncing => TOOLTIP_SYNCING,
        SyncBadge::Synced => TOOLTIP_SYNCED,
        SyncBadge::Error => TOOLTIP_ERROR,
    }
}
