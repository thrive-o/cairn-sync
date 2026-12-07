import { beforeEach, describe, expect, test } from "bun:test";
import { useDom } from "../testing/dom";
import { fakeTauri } from "../testing/fakeTauri";
import { AppEvent, Command, call, element, subscribe } from "./backend";

describe("backend bridge", () => {
  beforeEach(() => fakeTauri.reset());

  test("call invokes the Rust command with its arguments and returns the result", async () => {
    fakeTauri.respondTo(Command.NavigateToApp, "result");
    const result = await call<string>(Command.NavigateToApp, { appId: "docs" });
    expect(result).toBe("result");
    expect(fakeTauri.invocations).toEqual([
      { command: Command.NavigateToApp, args: { appId: "docs" } },
    ]);
  });

  test("subscribe hands only the event payload to the handler", async () => {
    const received: unknown[] = [];
    await subscribe<string>(AppEvent.Log, (payload) => received.push(payload));
    fakeTauri.emit(AppEvent.Log, "hello");
    expect(received).toEqual(["hello"]);
  });
});

describe("element", () => {
  useDom();

  test("returns the element with the given id", () => {
    document.body.innerHTML = '<h1 id="title">Drive</h1>';
    expect(element("title").textContent).toBe("Drive");
  });

  test("fails loudly when the page does not contain the element", () => {
    document.body.innerHTML = "";
    expect(() => element("missing")).toThrow("Missing element #missing");
  });
});
