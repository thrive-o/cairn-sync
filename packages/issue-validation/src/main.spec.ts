import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import {
  BODY_ENV,
  ERROR_EXIT_CODE,
  INVALID_EXIT_CODE,
  PROBLEMS_HEADING,
  SUCCESS_EXIT_CODE,
  TEMPLATE_DIRECTORY_ENV,
  TITLE_ENV,
} from "./constants";

const REPOSITORY_ROOT = join(import.meta.dir, "../../..");
const TEMPLATE_DIRECTORY = join(REPOSITORY_ROOT, ".github/ISSUE_TEMPLATE");
const MISSING_DIRECTORY = join(REPOSITORY_ROOT, "no-such-templates");
const MAIN_PATH = join(import.meta.dir, "main.ts");
const VALID_BODY =
  "### Area\n\nSync engine\n\n### Problem or need\n\nx\n\n### Proposed change\n\ny";

describe("main", () => {
  test("exits cleanly and prints nothing for a valid feature request", async () => {
    const result = await runMain("feat(sync): add events", VALID_BODY);

    expect(result.exitCode).toBe(SUCCESS_EXIT_CODE);
    expect(result.output).toBe("");
  });

  test("flags the untouched template title", async () => {
    const result = await runMain("fix(scope): short description", VALID_BODY);

    expect(result.exitCode).toBe(INVALID_EXIT_CODE);
    expect(result.output).toContain("placeholder");
  });

  test("exits with an error, not as invalid, when the templates cannot be read", async () => {
    const result = await runMain("feat(sync): add events", VALID_BODY, MISSING_DIRECTORY);

    expect(result.exitCode).toBe(ERROR_EXIT_CODE);
    expect(result.output).toBe("");
  });

  test("exits with a failure and lists the problems for an invalid issue", async () => {
    const result = await runMain("oops", "");

    expect(result.exitCode).toBe(INVALID_EXIT_CODE);
    expect(result.output).toContain(PROBLEMS_HEADING);
    expect(result.output).toContain("Conventional Commits");
  });
});

async function runMain(title: string, body: string, templateDirectory = TEMPLATE_DIRECTORY) {
  const child = Bun.spawn(["bun", MAIN_PATH], {
    cwd: REPOSITORY_ROOT,
    env: {
      ...Bun.env,
      [TITLE_ENV]: title,
      [BODY_ENV]: body,
      [TEMPLATE_DIRECTORY_ENV]: templateDirectory,
    },
    stdout: "pipe",
  });
  const output = await new Response(child.stdout).text();
  return { exitCode: await child.exited, output };
}
