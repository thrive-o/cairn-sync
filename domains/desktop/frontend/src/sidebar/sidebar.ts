import {
  AppEvent,
  Command,
  call,
  element,
  type NavigationState,
  type ProtonApp,
  type SyncBadge,
  subscribe,
} from "../shared/backend";
import { CLICK_EVENT } from "../shared/domEvents";
import { IconName, iconFor } from "../shared/icons";
import { SidebarElementId } from "./elementIds";

const ACTIVE_ATTRIBUTE = "data-active";
const STATE_ATTRIBUTE = "data-state";

const BUTTON_TAG = "button";
const BUTTON_TYPE = "button";
const ARIA_LABEL_ATTRIBUTE = "aria-label";
const APP_BUTTON_CLASS = "icon-button";

const appsContainer = element(SidebarElementId.Apps);
const syncDot = element(SidebarElementId.SyncDot);

void initialize();

async function initialize(): Promise<void> {
  element(SidebarElementId.SettingsIcon).innerHTML = iconFor(IconName.Settings);
  element(SidebarElementId.OpenSettings).addEventListener(
    CLICK_EVENT,
    () => void call(Command.OpenSettings),
  );
  renderApps(await call<ProtonApp[]>(Command.ListApps));
  markActive((await call<NavigationState>(Command.CurrentNavigation)).appId);
  showBadge(await call<SyncBadge>(Command.SyncBadge));
  await subscribe<NavigationState>(AppEvent.Navigated, ({ appId }) => markActive(appId));
  await subscribe<SyncBadge>(AppEvent.Badge, showBadge);
}

function renderApps(apps: ProtonApp[]): void {
  for (const app of apps) appsContainer.append(appButton(app));
}

function appButton(app: ProtonApp): HTMLButtonElement {
  const button = document.createElement(BUTTON_TAG);
  button.type = BUTTON_TYPE;
  button.className = APP_BUTTON_CLASS;
  button.title = app.name;
  button.setAttribute(ARIA_LABEL_ATTRIBUTE, app.name);
  button.dataset.appId = app.id;
  button.innerHTML = iconFor(app.id);
  button.addEventListener(CLICK_EVENT, () => void call(Command.NavigateToApp, { appId: app.id }));
  return button;
}

function markActive(appId: string | null): void {
  for (const button of appsContainer.querySelectorAll<HTMLElement>(BUTTON_TAG)) {
    button.setAttribute(ACTIVE_ATTRIBUTE, String(button.dataset.appId === appId));
  }
}

function showBadge(badge: SyncBadge): void {
  syncDot.setAttribute(STATE_ATTRIBUTE, badge);
}
