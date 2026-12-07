import { mock } from "bun:test";

type Responder = (args?: Record<string, unknown>) => unknown;
type DialogSelection = string | string[] | null;
type EventHandler = (event: { payload: unknown }) => void;

interface Invocation {
  command: string;
  args: Record<string, unknown> | undefined;
}

const NEXT_TASK_DELAY_MS = 0;

const invocations: Invocation[] = [];
const responders = new Map<string, Responder>();
const listeners = new Map<string, EventHandler[]>();
let dialogSelection: DialogSelection = null;
let dialogOptions: Record<string, unknown> | null = null;

mock.module("@tauri-apps/api/core", () => ({ invoke }));
mock.module("@tauri-apps/api/event", () => ({ listen }));
mock.module("@tauri-apps/plugin-dialog", () => ({ open }));

export const fakeTauri = {
  invocations,
  respondTo(command: string, value: unknown): void {
    responders.set(command, () => value);
  },
  respondWith(command: string, responder: Responder): void {
    responders.set(command, responder);
  },
  emit(event: string, payload?: unknown): void {
    for (const handler of listeners.get(event) ?? []) handler({ payload });
  },
  invocationsOf(command: string): Invocation[] {
    return invocations.filter((invocation) => invocation.command === command);
  },
  chooseFolder(selection: DialogSelection): void {
    dialogSelection = selection;
  },
  get lastDialogOptions(): Record<string, unknown> | null {
    return dialogOptions;
  },
  reset(): void {
    invocations.length = 0;
    responders.clear();
    listeners.clear();
    dialogSelection = null;
    dialogOptions = null;
  },
};

export function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, NEXT_TASK_DELAY_MS));
}

async function invoke(command: string, args?: Record<string, unknown>): Promise<unknown> {
  invocations.push({ command, args });
  const responder = responders.get(command);
  return responder?.(args);
}

async function listen(event: string, handler: EventHandler): Promise<() => void> {
  listeners.set(event, [...(listeners.get(event) ?? []), handler]);
  return () => undefined;
}

async function open(options: Record<string, unknown>): Promise<DialogSelection> {
  dialogOptions = options;
  return dialogSelection;
}
