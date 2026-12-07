import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { sleep, waitUntil } from "@proton-drive-unofficial/test-support";
import { freshImport, useDom } from "../../src/testing/dom";

const BRIDGE = new URL("./file_drop_bridge.js", import.meta.url);
const KEEP_ALIVE_MS = 300;
const KEEP_ALIVE_SLACK_MS = 100;
const TWO_KEEP_ALIVES_MS = KEEP_ALIVE_MS * 2 + KEEP_ALIVE_SLACK_MS;
const START = { x: 5, y: 6 };
const NEXT = { x: 7, y: 8 };
const FILE_NAME = "a.txt";
enum DragType {
  Enter = "dragenter",
  Over = "dragover",
  Leave = "dragleave",
  Drop = "drop",
}
const NATIVE_DRAG_EVENTS = Object.values(DragType);
const BODY_TAG = "body";
const SECOND_FILE_NAME = "b.txt";
const FIRST_CHUNK = "hello ";
const SECOND_CHUNK = "world";

interface DropBridge {
  enter(names: string[], x: number, y: number): void;
  over(x: number, y: number): void;
  leave(): void;
  begin(name: string): void;
  chunk(base64: string): void;
  end(): void;
  drop(x: number, y: number): void;
}

interface Recorded {
  type: string;
  names: string[];
}

let recorded: Recorded[];
let originalDragEvent: typeof DragEvent;

useDom();

describe("file drop bridge", () => {
  beforeEach(async () => {
    recorded = [];
    originalDragEvent = globalThis.DragEvent;
    globalThis.DragEvent = dataTransferKeepingDragEvent();
    document.body.replaceWith(document.createElement(BODY_TAG));
    for (const type of NATIVE_DRAG_EVENTS) record(type);
    await freshImport(BRIDGE);
  });

  afterEach(() => {
    bridge().leave();
    globalThis.DragEvent = originalDragEvent;
  });

  test("entering a drag fires dragenter then dragover carrying the file names", () => {
    bridge().enter([FILE_NAME, SECOND_FILE_NAME], START.x, START.y);
    expect(recordedTypes()).toEqual([DragType.Enter, DragType.Over]);
    expect(recorded[0]?.names).toEqual([FILE_NAME, SECOND_FILE_NAME]);
  });

  test("moving inside the same target fires only dragover", () => {
    bridge().enter([FILE_NAME], START.x, START.y);
    recorded.length = 0;
    bridge().over(NEXT.x, NEXT.y);
    expect(recordedTypes()).toEqual([DragType.Over]);
  });

  test("keeps the drag alive with repeated dragover events", async () => {
    bridge().enter([FILE_NAME], START.x, START.y);
    recorded.length = 0;
    await waitUntil(() => recordedTypes().length >= 2, TWO_KEEP_ALIVES_MS * 2);
    expect(new Set(recordedTypes())).toEqual(new Set([DragType.Over]));
  });

  test("leaving fires dragleave and stops the keep-alive", async () => {
    bridge().enter([FILE_NAME], START.x, START.y);
    recorded.length = 0;
    bridge().leave();
    await sleep(TWO_KEEP_ALIVES_MS);
    expect(recordedTypes()).toEqual([DragType.Leave]);
  });

  test("dropping delivers the transferred files with their content", async () => {
    const dropped = collectDroppedFiles();
    bridge().enter([FILE_NAME], START.x, START.y);
    transferFile(FILE_NAME, FIRST_CHUNK, SECOND_CHUNK);
    bridge().drop(START.x, START.y);
    expect(dropped.map((file) => file.name)).toEqual([FILE_NAME]);
    expect(await dropped[0]?.text()).toBe(`${FIRST_CHUNK}${SECOND_CHUNK}`);
  });

  test("a drop clears the pending files", () => {
    const dropped = collectDroppedFiles();
    transferFile(FILE_NAME, "content");
    bridge().drop(START.x, START.y);
    bridge().drop(START.x, START.y);
    expect(dropped).toHaveLength(1);
  });

  test("leaving discards files received for the cancelled drag", () => {
    const dropped = collectDroppedFiles();
    transferFile(FILE_NAME, "content");
    bridge().leave();
    bridge().drop(START.x, START.y);
    expect(dropped).toHaveLength(0);
  });

  test("native drag events are swallowed while a bridged drag is active", () => {
    const reached = countDragOverEvents();
    bridge().enter([FILE_NAME], START.x, START.y);
    reached.reset();
    document.body.dispatchEvent(trustedDragEvent(DragType.Over));
    expect(reached.count()).toBe(0);
  });

  test("native drag events pass through when no bridged drag is active", () => {
    const reached = countDragOverEvents();
    document.body.dispatchEvent(trustedDragEvent(DragType.Over));
    expect(reached.count()).toBe(1);
  });
});

function dataTransferKeepingDragEvent(): typeof DragEvent {
  return class extends Event {
    readonly dataTransfer: DataTransfer | null;
    readonly relatedTarget: EventTarget | null;

    constructor(type: string, init: DragEventInit) {
      super(type, init);
      this.dataTransfer = init.dataTransfer ?? null;
      this.relatedTarget = init.relatedTarget ?? null;
    }
  } as unknown as typeof DragEvent;
}

function bridge(): DropBridge {
  return (window as unknown as { __driveBridgeDrop: DropBridge }).__driveBridgeDrop;
}

function record(type: string): void {
  document.body.addEventListener(type, (event) => {
    const files = [...((event as DragEvent).dataTransfer?.files ?? [])];
    recorded.push({ type, names: files.map((file) => file.name) });
  });
}

function recordedTypes(): string[] {
  return recorded.map((entry) => entry.type);
}

function transferFile(name: string, ...chunks: string[]): void {
  bridge().begin(name);
  for (const chunk of chunks) bridge().chunk(btoa(chunk));
  bridge().end();
}

function collectDroppedFiles(): File[] {
  const dropped: File[] = [];
  document.body.addEventListener(DragType.Drop, (event) => {
    dropped.push(...((event as DragEvent).dataTransfer?.files ?? []));
  });
  return dropped;
}

function countDragOverEvents() {
  let received = 0;
  document.body.addEventListener(DragType.Over, () => {
    received += 1;
  });
  return {
    count: () => received,
    reset: () => {
      received = 0;
    },
  };
}

function trustedDragEvent(type: string): Event {
  const event = new Event(type, { cancelable: true });
  Object.defineProperty(event, "isTrusted", { value: true });
  return event;
}
