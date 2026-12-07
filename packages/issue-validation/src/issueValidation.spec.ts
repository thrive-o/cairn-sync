import { describe, expect, test } from "bun:test";
import { IssueProblem, validateIssue } from "./issueValidation";
import type { IssueContent, IssueForm } from "./types";

const FORMS: IssueForm[] = [
  { name: "Bug", requiredHeadings: ["### Area", "### Problem"] },
  { name: "Feature", requiredHeadings: ["### Area", "### Proposed change"] },
];
const BUG_BODY = "### Area\n\nSync engine\n\n### Problem\n\nIt breaks";
const VALID_ISSUE: IssueContent = { title: "fix(sync): stop losing files", body: BUG_BODY };

describe("validateIssue", () => {
  test("accepts a Conventional Commits title and a body that matches a form", () => {
    expect(validateIssue(VALID_ISSUE, FORMS)).toEqual([]);
  });

  test("accepts a body that matches another form", () => {
    const body = "### Area\n\nSync engine\n\n### Proposed change\n\nAdd events";

    expect(validateIssue({ ...VALID_ISSUE, body }, FORMS)).toEqual([]);
  });

  test("accepts Windows line endings in the body", () => {
    const body = BUG_BODY.replaceAll("\n", "\r\n");

    expect(validateIssue({ ...VALID_ISSUE, body }, FORMS)).toEqual([]);
  });

  test("accepts a title without a scope and a breaking change marker", () => {
    expect(validateIssue({ ...VALID_ISSUE, title: "feat!: drop the old format" }, FORMS)).toEqual(
      [],
    );
  });

  test.each([
    "Stop losing files",
    "bug(sync): stop losing files",
    "fix(sync) stop losing files",
    "fix(sync):",
    "",
  ])("rejects the title %p", (title) => {
    expect(validateIssue({ ...VALID_ISSUE, title }, FORMS)).toEqual([IssueProblem.TitleFormat]);
  });

  test("accepts a real title that merely ends with the placeholder words", () => {
    const title = "fix(sync): improve the short description";

    expect(validateIssue({ ...VALID_ISSUE, title }, FORMS)).toEqual([]);
  });

  test("rejects the untouched template placeholder", () => {
    const title = "fix(scope): short description";

    expect(validateIssue({ ...VALID_ISSUE, title }, FORMS)).toEqual([
      IssueProblem.TitlePlaceholder,
    ]);
  });

  test.each([
    ["an empty body", ""],
    ["free text", "It breaks"],
    ["a form with a missing heading", "### Area\n\nSync engine"],
    ["a heading that is only part of a line", "see ### Area and ### Problem here"],
  ])("rejects %s", (_name, body) => {
    expect(validateIssue({ ...VALID_ISSUE, body }, FORMS)).toEqual([IssueProblem.BodyLayout]);
  });

  test("reports the title and the body problems together", () => {
    expect(validateIssue({ title: "oops", body: "" }, FORMS)).toEqual([
      IssueProblem.TitleFormat,
      IssueProblem.BodyLayout,
    ]);
  });
});
