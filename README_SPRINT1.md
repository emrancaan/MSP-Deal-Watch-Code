# Sprint 1 — Broker Intelligence Engine

Copy files `10_DealModel.gs` through `18_Sprint1Tests.gs` into the existing project root.

Run locally:

```powershell
npm run validate
npm run deploy
```

Then run these manual Apps Script tests:

```text
testSprint1GenericParser
testSprint1DuplicateComparison
```

These tests do not access Gmail and do not modify the spreadsheet.

After both tests pass, add this block inside `syncDealWatchGmail()` after `direction`, `subject`, and `plainBody` are available:

```javascript
if (
  direction === 'Incoming' &&
  isLikelyOpportunityEmail_(subject, plainBody)
) {
  ingestOpportunityEmail_(message);
}
```

For the first live test, label only one new broker email with `DealWatch`, run `syncDealWatchGmail` manually, and inspect the Deal Pipeline.

Do not create another trigger. The existing Version 2 trigger is sufficient.
