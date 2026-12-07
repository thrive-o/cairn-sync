import {
  BODY_ENV,
  ERROR_EXIT_CODE,
  INVALID_EXIT_CODE,
  ISSUE_TEMPLATE_DIRECTORY,
  LINE_BREAK,
  PROBLEM_BULLET,
  PROBLEMS_HEADING,
  SUCCESS_EXIT_CODE,
  TEMPLATE_DIRECTORY_ENV,
  TITLE_ENV,
} from "./constants";
import { loadIssueForms } from "./issueForms";
import { validateIssue } from "./issueValidation";

process.exitCode = await checkIssue().catch(reportError);

async function checkIssue(): Promise<number> {
  const forms = await loadIssueForms(
    process.env[TEMPLATE_DIRECTORY_ENV] ?? ISSUE_TEMPLATE_DIRECTORY,
  );
  const problems = validateIssue(
    { title: process.env[TITLE_ENV] ?? "", body: process.env[BODY_ENV] ?? "" },
    forms,
  );
  if (problems.length === 0) return SUCCESS_EXIT_CODE;
  const lines = [PROBLEMS_HEADING, ...problems.map((problem) => `${PROBLEM_BULLET}${problem}`)];
  console.log(lines.join(LINE_BREAK));
  return INVALID_EXIT_CODE;
}

function reportError(error: unknown): number {
  console.error(error instanceof Error ? error.message : String(error));
  return ERROR_EXIT_CODE;
}
