export const SVG_TAG = "<svg";
const SVG_OPEN = `${SVG_TAG} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">`;
const SVG_CLOSE = "</svg>";

export enum IconName {
  Back = "back",
  Forward = "forward",
  Settings = "settings",
  ChevronDown = "chevron-down",
}

const ICON_PATHS: Record<string, string> = {
  drive: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  docs: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/>',
  sheets: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M4 15h16M10 4v16"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pass: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l3 3M14 9l2 2"/>',
  wallet:
    '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M16 12h5v4h-5a2 2 0 0 1 0-4z"/>',
  [IconName.Back]: '<path d="m15 6-6 6 6 6"/>',
  [IconName.Forward]: '<path d="m9 6 6 6-6 6"/>',
  [IconName.ChevronDown]: '<path d="m6 9 6 6 6-6"/>',
  [IconName.Settings]:
    '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
};

const FALLBACK_PATH = '<circle cx="12" cy="12" r="8"/>';

export function iconFor(name: string): string {
  return `${SVG_OPEN}${ICON_PATHS[name] ?? FALLBACK_PATH}${SVG_CLOSE}`;
}
