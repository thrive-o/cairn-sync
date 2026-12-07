import {
  AppEvent,
  Command,
  call,
  element,
  type HistoryState,
  type NavigationState,
  subscribe,
} from "../shared/backend";
import { CLICK_EVENT } from "../shared/domEvents";
import { historyControls } from "../shared/historyControls";
import { IconName, iconFor } from "../shared/icons";
import { HeaderElementId } from "./elementIds";

const title = element(HeaderElementId.Title);
const backButton = element<HTMLButtonElement>(HeaderElementId.Back);
const forwardButton = element<HTMLButtonElement>(HeaderElementId.Forward);
const menuButton = element<HTMLButtonElement>(HeaderElementId.HistoryMenu);

void initialize();

async function initialize(): Promise<void> {
  backButton.innerHTML = iconFor(IconName.Back);
  forwardButton.innerHTML = iconFor(IconName.Forward);
  menuButton.innerHTML = iconFor(IconName.ChevronDown);
  backButton.addEventListener(CLICK_EVENT, () => void call(Command.GoBack));
  forwardButton.addEventListener(CLICK_EVENT, () => void call(Command.GoForward));
  menuButton.addEventListener(CLICK_EVENT, () => void showHistoryMenu());
  showTitle(await call<NavigationState>(Command.CurrentNavigation));
  showHistory(await call<HistoryState>(Command.CurrentHistory));
  await subscribe<NavigationState>(AppEvent.Navigated, showTitle);
  await subscribe<HistoryState>(AppEvent.History, showHistory);
}

function showHistoryMenu(): Promise<void> {
  const area = backButton.parentElement?.getBoundingClientRect();
  return call(Command.ShowHistoryMenu, { x: area?.left ?? 0, y: area?.bottom ?? 0 });
}

function showTitle(state: NavigationState): void {
  title.textContent = state.title;
}

function showHistory(state: HistoryState): void {
  const controls = historyControls(state);
  backButton.disabled = !controls.backEnabled;
  forwardButton.disabled = !controls.forwardEnabled;
  menuButton.disabled = !controls.menuEnabled;
}
