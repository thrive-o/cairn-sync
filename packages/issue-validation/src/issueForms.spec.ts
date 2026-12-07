import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MALFORMED_FORM_MESSAGE } from "./constants";
import { loadIssueForms } from "./issueForms";

const TEMPLATE_DIRECTORY = join(import.meta.dir, "../../../.github/ISSUE_TEMPLATE");
const BUG_FORM_NAME = "Bug report";
const FEATURE_FORM_NAME = "Feature request";

describe("loadIssueForms", () => {
  test("loads one form per template and ignores the template config", async () => {
    const forms = await loadIssueForms(TEMPLATE_DIRECTORY);

    expect(forms.map((form) => form.name).sort()).toEqual([BUG_FORM_NAME, FEATURE_FORM_NAME]);
  });

  test("lists only the required fields as headings, in form order", async () => {
    const forms = await loadIssueForms(TEMPLATE_DIRECTORY);

    const bugForm = forms.find((form) => form.name === BUG_FORM_NAME);
    expect(bugForm?.requiredHeadings).toEqual([
      "### Area",
      "### Problem",
      "### Steps to reproduce",
      "### App version",
      "### Distribution, desktop and session",
    ]);
  });

  test("does not list optional fields or the markdown intro", async () => {
    const forms = await loadIssueForms(TEMPLATE_DIRECTORY);

    const featureForm = forms.find((form) => form.name === FEATURE_FORM_NAME);
    expect(featureForm?.requiredHeadings).toEqual([
      "### Area",
      "### Problem or need",
      "### Proposed change",
    ]);
  });
});

describe("loadIssueForms with a malformed template", () => {
  let directory = "";
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "issue-forms-"));
  });
  afterEach(() => rm(directory, { recursive: true, force: true }));

  test("fails loudly instead of returning a form without headings", async () => {
    await writeFile(join(directory, "broken.yml"), "name: Broken\n");

    await expect(loadIssueForms(directory)).rejects.toThrow(MALFORMED_FORM_MESSAGE);
  });
});
