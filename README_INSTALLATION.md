# MSP Deal Watch — Unified Sprints 4, 5 and 6

This pack combines:

## Sprint 4
- Workflow orchestration
- Due diligence checklist
- Missing-document engine
- Analysis repository
- Deal decision dashboard
- Investment memo export
- Draft action queue
- Pipeline-stage automation

## Sprint 5
- Scheduled analysis
- Dashboard refresh
- Google Docs template generation
- Gmail draft creation after explicit approval
- Central settings and reusable Drive structure
- Operational logging

## Sprint 6
- One-click installer and schema migrations
- Health checks
- Version tracking
- Backup support
- Trigger management
- Safer release and rollback preparation

---

# Important dependency

This pack uses the analysis functions from Sprint 3.

Keep these Sprint 3 files installed:

- 22_FinancialDueDiligence.gs
- 23_CustomerDueDiligence.gs
- 24_TechnicalDueDiligence.gs
- 25_CyberDueDiligence.gs
- 26_ManagementReview.gs
- 27_VendorAnalysis.gs
- 28_LegalDueDiligence.gs
- 29_ValuationEngine.gs
- 30_InvestmentCommittee.gs

---

# Easy installation

## Method A — automatic Windows installation

1. Extract this ZIP into your Apps Script project folder:

   `C:\Users\zarai\Documents\MSP-Deal-Watch-Code`

2. Double-click:

   `INSTALL.bat`

3. After deployment, open the Apps Script editor.

4. Run:

   `installSprints456`

5. Approve the requested Google permissions.

6. Run:

   `createStandardInvestmentMemoTemplate`

The installer will automatically:

- create required worksheets,
- add the new Deal Pipeline columns,
- create dropdown validations,
- create the Google Drive folder structure,
- install daily triggers,
- add menu commands,
- save version `6.0.0`.

## Method B — manual terminal installation

Open PowerShell in the project folder and run:

```powershell
npm run validate
npm run deploy
```

Then run these Apps Script functions:

```text
installSprints456
createStandardInvestmentMemoTemplate
runS456HealthCheck
```

---

# Investment Memo setup

The easiest method is to run:

```text
createStandardInvestmentMemoTemplate
```

This function automatically:

1. Creates `MSP Deal Watch Documents/Templates`.
2. Creates a Google Doc named `Investment Memo Template`.
3. Inserts all supported placeholders.
4. Stores the template ID in the Settings sheet.

The template supports:

```text
{{Company}}
{{Reference}}
{{Score100}}
{{CommitteeScore}}
{{CommitteeDecision}}
{{FairValue}}
{{SuggestedOffer}}
{{MaximumPrice}}
{{WalkAwayPrice}}
{{DDCompletion}}
{{FinancialRisk}}
{{CustomerRisk}}
{{TechnicalRisk}}
{{CyberRisk}}
{{ManagementRisk}}
{{VendorRisk}}
{{LegalRisk}}
{{KeyRisks}}
{{MissingDocuments}}
{{Recommendation}}
{{AnalysedAt}}
```

To generate a memo:

1. Select a deal row in `Deal Pipeline`.
2. Open the `MSP Deal Watch` menu.
3. Choose `Create Memo for Selected Deal`.

The URL is saved into the `Investment Memo URL` column.

---

# Draft Action Queue setup

The installer creates the `Draft Queue` sheet automatically.

Workflow:

```text
Ready for Review
→ Approved
→ Draft Created
→ Sent manually
```

The pack never sends email automatically.

To create Gmail drafts:

1. Review and edit the draft in `Draft Queue`.
2. Enter the recipient.
3. Change Status to `Approved`.
4. In `Settings`, change `Create Gmail Drafts` to `TRUE`.
5. Run:

   `processApprovedDraftQueue`

This creates Gmail drafts only. You must open Gmail, review them and press Send yourself.

Recommended draft types:

- Missing Documents Request
- NDA Request
- Information Memorandum Request
- Clarification Questions
- Management Meeting Request
- Indicative Offer
- Vendor Finance Proposal
- Earn-Out Proposal
- Decline Opportunity

---

# Daily automation

The installer creates:

- one daily deal-analysis trigger,
- one daily dashboard-refresh trigger.

Change hours in the Settings sheet:

```text
Analysis Hour
Dashboard Refresh Hour
```

Run `installSprints456` again after changing the hours so the triggers are rebuilt.

---

# Safety defaults

These are disabled by default:

```text
Auto Advance Pipeline = FALSE
Create Gmail Drafts = FALSE
```

No email is sent automatically.

---

# Tests

Run:

```text
testS456InstallerSchema
testS456Checklist
testS456ValuationAndCommittee
testS456DraftQueue
runS456HealthCheck
```

---

# Recommended installation order

1. Back up your spreadsheet.
2. Confirm Sprint 3 files are installed.
3. Extract this pack into the local clasp project.
4. Run `INSTALL.bat`.
5. Run `installSprints456`.
6. Run `createStandardInvestmentMemoTemplate`.
7. Run `runS456HealthCheck`.
8. Run the four smoke tests.
9. Test one real opportunity manually.
10. Keep `Auto Advance Pipeline` disabled until satisfied with results.
