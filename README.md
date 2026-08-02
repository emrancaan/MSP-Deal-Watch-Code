# MSP Deal Watch CRM

Google Apps Script CRM for broker-email ingestion, opportunity scoring, due diligence, valuation, decision support, and approval-only Gmail drafts.

For day-to-day operation, see the [simplified user manual](USER_MANUAL.md).

## Safety defaults

- The project never sends email automatically.
- Gmail draft creation requires `Create Gmail Drafts = TRUE` in `S456 Settings`.
- Pipeline stage automation requires `Auto Advance Pipeline = TRUE`.
- Test changes against a copied spreadsheet before enabling either option.

## Project layout

- `00`-`09`: Version 2 core CRM.
- `10`-`19`: broker ingestion and canonical 100-point scoring.
- `20`-`35`: due-diligence and valuation engines.
- `36`-`52`: unified workflow, installer, dashboards, queues, health checks, and public commands.

The superseded Sprint 3 offer, negotiation, and text-memo builders are retained under `docs/history/legacy-code/` and excluded from deployment.

The V2 core owns `Settings`, `Draft Queue`, and `Weekly Dashboard`. The unified workflow owns `S456 Settings`, `Action Queue`, and `Dashboard`. Running `installSprints456` migrates legacy unified settings and draft rows without deleting the original data.

## Local setup

1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.clasp.example.json` to `.clasp.json` and set the Apps Script project ID.
4. Run `npm run validate`.
5. Run `npm run push`.

The backup command is cross-platform and writes timestamped copies to `backups/` before each push.

## Apps Script setup

Run these functions from the Apps Script editor:

1. `installDealWatchAutomationV2`
2. `installScore100Upgrade`
3. `installSprints456`
4. `createStandardInvestmentMemoTemplate`
5. `runMSPDealWatchSystemCheck`
6. `runMSPDealWatchSmokeTests`

Refresh the spreadsheet after installation. Both `MSP CRM` and `MSP Deal Watch` menus should appear.

## Validation

Before deployment, run:

```text
npm run validate
npm run backup
```

For the first live test, label one broker email with `DealWatch`, run `syncDealWatchGmail`, and inspect the pipeline, communications log, due-diligence register, and Drive files. A Gmail backlog is processed in stable pages across successive runs.
