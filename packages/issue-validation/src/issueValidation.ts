import {
  CONVENTIONAL_TYPES,
  LINE_BREAK_PATTERN,
  PLACEHOLDER_DESCRIPTION,
  PLACEHOLDER_SEPARATOR,
  TITLE_SCOPE_PATTERN,
  TITLE_SUFFIX_PATTERN,
  TYPE_SEPARATOR,
} from "./constants";
import type { IssueContent, IssueForm } from "./types";

const TITLE_PATTERN = new RegExp(
  `^(${CONVENTIONAL_TYPES.join(TYPE_SEPARATOR)})${TITLE_SCOPE_PATTERN}${TITLE_SUFFIX_PATTERN}`,
);

export enum IssueProblem {
  TitleFormat = "The title must follow Conventional Commits, for example `fix(sync): short summary`.",
  TitlePlaceholder = "The title still contains the template placeholder; describe the issue.",
  BodyLayout = "The body does not match any issue form. Open the issue again from one of the forms.",
}

export function validateIssue(issue: IssueContent, forms: IssueForm[]): IssueProblem[] {
  return [...validateTitle(issue.title), ...validateBody(issue.body, forms)];
}

function validateTitle(title: string): IssueProblem[] {
  if (!TITLE_PATTERN.test(title)) return [IssueProblem.TitleFormat];
  if (title.endsWith(`${PLACEHOLDER_SEPARATOR}${PLACEHOLDER_DESCRIPTION}`))
    return [IssueProblem.TitlePlaceholder];
  return [];
}

function validateBody(body: string, forms: IssueForm[]): IssueProblem[] {
  const matchesAnyForm = forms.some((form) => hasAllHeadings(body, form));
  return matchesAnyForm ? [] : [IssueProblem.BodyLayout];
}

function hasAllHeadings(body: string, form: IssueForm): boolean {
  const lines = body.split(LINE_BREAK_PATTERN);
  return form.requiredHeadings.every((heading) => lines.includes(heading));
}
