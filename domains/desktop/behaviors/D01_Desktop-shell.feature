# @e2e-skip reason: the app is a native Tauri window with a system tray and no browser or HTTP surface.
# Its event formatting is covered by bun tests in domains/desktop/frontend/src/settings/syncEvents.spec.ts and the
# CLI download by domains/desktop/frontend/scripts/cliDownload.spec.ts. The window and tray need a desktop session.
@desktop @e2e-skip
Feature: Desktop shell

  Scenario: The app opens Proton Drive
    When the user starts the app
    Then the Proton Drive web app is shown in the main window

  Scenario: Closing the main window keeps the app running
    Given the main window is open
    When the user closes the main window
    Then the window is hidden and the tray icon stays

  Scenario: The tray menu reopens the app
    Given the main window is hidden
    When the user chooses "Open Proton Drive" in the tray menu
    Then the main window is shown again

  Scenario: The tray menu opens the synced folder
    Given the user has chosen a local folder
    When the user chooses "Open synced folder" in the tray menu
    Then the local folder opens in the file manager

  Scenario: The tray menu asks for a folder when none is chosen
    Given the user has not chosen a local folder
    When the user chooses "Open synced folder" in the tray menu
    Then the settings window opens

  Scenario: Saving the settings starts the sync
    Given the user has chosen a local folder and a Proton Drive folder
    When the user saves the settings
    Then the sync starts and the status shows its progress

  Scenario: Saving incomplete settings is refused
    Given the user left one folder empty
    When the user saves the settings
    Then the sync does not start and the status asks for both folders

  Scenario: Quitting stops the sync
    Given the sync is running
    When the user chooses "Quit" in the tray menu
    Then the sync program stops and the app exits

  Scenario: The third-party notice is visible
    When the user opens the settings window
    Then the window states that the app is not supported by Proton

  Scenario: The sidebar opens a Proton app
    Given the main window is open
    When the user clicks the Docs icon in the sidebar
    Then Proton Docs is shown and the header names the app "Docs"

  Scenario: Back and forward are disabled without history
    Given the user has not navigated anywhere
    Then the back and forward buttons are disabled

  Scenario: Back becomes available after navigating
    Given the user opened Proton Docs from Proton Drive
    Then the back button is enabled and the forward button is disabled

  Scenario: The history menu shows the whole history
    Given the user visited several pages
    When the user clicks the small arrow next to the back button
    Then a menu lists every history entry with the current one checked

  Scenario: Choosing a history entry navigates to it
    Given the history menu is open
    When the user chooses an older entry
    Then the window shows that page

  Scenario: The tray shows the sync state
    Given the sync is running
    Then the tray icon is the Proton Drive icon with a badge for the sync state

  Scenario: A logged-out sync account is connected in the app
    Given the sync account is not logged in
    When the user opens a Proton app in the main window
    Then a sign-in window opens inside the app
    And no external browser is opened

  Scenario: Approving the sign-in starts the sync
    Given the sign-in window is open
    When the user approves the sign-in
    Then the window closes and the sync starts

  Scenario: Closing the sign-in window cancels it
    Given the sign-in window is open
    When the user closes the window
    Then the settings window states that the sign-in was not completed

  Scenario: The user connects the account on demand
    Given the sync account is not logged in
    When the user chooses "Connect account" in the settings window
    Then a sign-in window opens inside the app

  Scenario: Dropping files uploads them
    Given a Proton Drive folder is open
    When the user drops files on the window
    Then the Proton page shows its drop to upload overlay while dragging
    And the files are uploaded through the Proton page
    And the dropped file is never opened in the window

  Scenario: Dropping a folder does nothing
    Given a Proton Drive folder is open
    When the user drops a folder on the window
    Then no upload starts

  Scenario: The window content fills the window after a resize
    Given the main window is open
    When the user maximizes the window and then restores it
    Then the sidebar, the header and the content fill the window
    And no edge of the content is cut off
