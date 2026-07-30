# MSP Deal Watch CRM Version 2 — Modular Build

This package contains the tested Version 2 script reorganised into Google Apps Script modules. Behaviour and public function names have been preserved.

## Install over the existing clasp project

1. Make a Git checkpoint: `git add .; git commit -m "Before modular refactor"`
2. Copy all `.gs` files and `appsscript.json` from this package into the clasp project folder.
3. Remove the old monolithic `DealWatchV2.js`, `DealWatchV2.gs`, or `MSP_Deal_Watch_CRM_V2.gs` so functions are not duplicated.
4. Run `clasp status`, then `clasp push`.
5. Refresh the spreadsheet.

## Tests, in order

1. `recalculateAllDealScores`
2. `refreshDealWatchDashboard`
3. `flagPossibleDuplicates`
4. `syncDealWatchGmail`

Do not rerun `installDealWatchAutomationV2` unless the scheduled trigger must be rebuilt. Existing Apps Script triggers belong to the project and normally remain after a push.

## Modules

- `00_Config.gs`: constants and sheet configuration
- `01_Menu_Installer.gs`: menu, installer, trigger and orchestration
- `02_Gmail.gs`: Gmail retrieval, matching and classification
- `03_Pipeline.gs`: pipeline updates and duplicate detection
- `04_Scoring.gs`: acquisition scoring
- `05_Drive.gs`: Drive folders and attachment storage
- `06_Dashboard.gs`: weekly dashboard
- `07_Drafts.gs`: approval-only reply suggestions
- `08_Utilities.gs`: shared helpers
- `09_Logging_Settings.gs`: logs, settings and schema checks
- `99_Legacy_Unclassified.gs`: retained helper functions not yet assigned to a domain module
