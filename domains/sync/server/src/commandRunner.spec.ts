import { describe, expect, test } from "bun:test";
import { cleanEnvironment } from "./commandRunner";
import { RUNTIME_MODE_ENV } from "./constants";

describe("cleanEnvironment", () => {
  test("removes the variable that makes the CLI behave as the Bun runtime", () => {
    const environment = cleanEnvironment({ [RUNTIME_MODE_ENV]: "1", HOME: "/home/user" });
    expect(environment).toEqual({ HOME: "/home/user" });
  });

  test("keeps every other variable", () => {
    expect(cleanEnvironment({ PATH: "/bin" })).toEqual({ PATH: "/bin" });
  });
});
