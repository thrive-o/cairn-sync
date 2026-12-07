# @e2e-skip reason: the sync engine is a headless sidecar with no browser or HTTP surface.
# Its behavior is covered by bun tests in domains/sync/server/src/syncEngine.spec.ts and syncPlanner.spec.ts.
@sync @e2e-skip
Feature: Two-way folder sync

  Background:
    Given the user has chosen a local folder and a Proton Drive folder to sync

  Scenario: A new local file is uploaded
    When the user adds a file to the local folder
    Then the file appears in the Proton Drive folder

  Scenario: A new remote file is downloaded
    When a file is added to the Proton Drive folder
    Then the file appears in the local folder

  Scenario: A local edit is propagated
    Given a file is already in sync
    When the user edits the file locally
    Then the Proton Drive file receives the new content

  Scenario: A remote edit is propagated
    Given a file is already in sync
    When the file is edited in Proton Drive
    Then the local file receives the new content

  Scenario: A local deletion moves the remote file to the trash
    Given a file is already in sync
    When the user deletes the file locally
    Then the Proton Drive file is moved to the trash

  Scenario: A remote deletion removes the local file
    Given a file is already in sync
    When the file is deleted in Proton Drive
    Then the local file is removed

  Scenario: Concurrent edits keep both versions
    Given a file is already in sync
    When the file is edited locally and in Proton Drive before the next sync
    Then the local folder keeps the remote version under the original name
    And the local version is kept as a conflict copy on both sides

  Scenario: A failed transfer is retried
    Given an upload fails
    When the next sync cycle runs
    Then the file is uploaded without data loss

  Scenario: A suspicious mass deletion is refused
    Given most synced files appear to be missing on one side
    When a sync cycle runs
    Then no deletion is applied
    And the user is told the cycle failed

  Scenario: Proton Docs are skipped
    Given the Proton Drive folder contains a Proton Docs document
    When a sync cycle runs
    Then the document is neither downloaded nor deleted
    And the cycle does not fail
