# @e2e-skip reason: the check runs in a GitHub Actions workflow on issue events, which has no browser or local surface.
# The rules are covered by bun tests in packages/issue-validation/src (issueValidation.spec.ts, issueForms.spec.ts, main.spec.ts).
@issue-validation @e2e-skip
Feature: Issue validation

  Scenario: An issue that follows a form is accepted
    Given an issue with a Conventional Commits title and every required form heading
    When the issue is opened, edited or reopened
    Then the issue is not flagged

  Scenario: An issue with a wrong title is flagged
    Given an issue whose title does not follow Conventional Commits
    When the issue is opened, edited or reopened
    Then the issue gets the "invalid" label and a comment that explains the title rule

  Scenario: An issue with the untouched title placeholder is flagged
    Given an issue titled "fix(scope): short description"
    When the issue is opened, edited or reopened
    Then the issue gets the "invalid" label and a comment that asks for a real description

  Scenario: A real title that ends with the placeholder words is accepted
    Given an issue titled "fix(sync): improve the short description"
    When the issue is opened, edited or reopened
    Then the issue is not flagged

  Scenario: An issue that does not match any form is flagged
    Given an issue created through the API with free text
    When the issue is opened, edited or reopened
    Then the issue gets the "invalid" label and a comment that asks to use a form

  Scenario: A corrected issue loses the flag
    Given a flagged issue
    When the author edits it so that it follows a form
    Then the "invalid" label is removed

  Scenario: A broken form file fails the check instead of flagging the issue
    Given an issue template file that is not an issue form
    When the issue is opened, edited or reopened
    Then the check fails with an error and the issue is not labelled
