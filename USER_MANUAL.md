# MSP Deal Watch CRM — Simplified User Manual

## 1. What the system does

MSP Deal Watch helps you:

- collect broker emails and supported attachments;
- keep opportunities in one deal pipeline;
- score and compare deals;
- prepare due-diligence checklists and valuations;
- create investment memos;
- prepare Gmail drafts for review.

The system does **not** send email automatically. It only creates a Gmail draft after a user approves the item.

## 2. Start here

1. Open the MSP Deal Watch Google Sheet.
2. Wait a few seconds for the menus to load.
3. Confirm that the top menu contains:
   - **MSP CRM**
   - **MSP Deal Watch**
4. Open **MSP Deal Watch → Run Health Check**.
5. Confirm that the required checks show `PASS`. The investment memo template may show `OPTIONAL` if it has not been created yet.

If the menus do not appear, refresh the browser tab. If they are still missing, contact the system administrator.

## 3. Add a deal from Gmail

1. In Gmail, apply the label `DealWatch` to the broker email or conversation.
2. Return to the Google Sheet.
3. Select **MSP CRM → Sync Gmail only**.
4. Check the following sheets:
   - **Deal Pipeline** — the opportunity appears or an existing deal is updated;
   - **Communications** — the email is logged;
   - **Due Diligence** — supported attachments are recorded;
   - Google Drive — attachments are saved under **MSP Deal Watch Documents**.

The normal automated CRM sync runs every three hours. A large Gmail backlog may require more than one run.

## 4. Review and complete a deal

Open **Deal Pipeline**, find the deal, and check its details. For analysis, the following fields must contain valid values:

- company name or reference;
- **Score /100**;
- **Turnover** or **Revenue**;
- **EBITDA**;
- **Recurring Revenue %**.

Enter percentages as either `75%` or `75`. Do not enter a recurring revenue value below 0 or above 100.

Add other available information, such as asking price, growth, customer concentration, technology, cyber controls, employees, vendors, and legal checks. More complete information produces a more useful assessment.

Do not rename or delete sheet headings. The system uses them to locate deal information.

## 5. Analyse a deal

1. Open **Deal Pipeline**.
2. Click any cell in the deal's row.
3. Select **MSP Deal Watch → Analyse Selected Deal**.
4. Review the results in:
   - **Deal Analysis** — scores, recommendation, valuation, and risks;
   - **DD Checklist** — required checks and document status;
   - **Deal Timeline** — important activity;
   - **Dashboard** — overall decision information.

To update all deals, select **MSP Deal Watch → Analyse All Deals**. This can take several minutes and may continue automatically if there are many rows.

Scheduled analysis normally runs daily at the hour shown in **S456 Settings**.

## 6. Update due diligence

Use **DD Checklist** to manage each requested item:

1. Find the company or reference.
2. Update **Status** using one of the available choices.
3. Add an owner, due date, Drive link, or notes where needed.
4. Re-run the selected deal analysis after important updates.

Typical statuses include `Requested`, `Received`, `Under Review`, `Approved`, and `Not Applicable`.

## 7. Create an investment memo

1. Ensure the deal analysis has enough information.
2. In **Deal Pipeline**, click the deal's row.
3. Select **MSP Deal Watch → Create Memo for Selected Deal**.
4. Open the link written into **Investment Memo URL**.
5. Review and edit the Google Doc before sharing it.

If no standard template exists, ask the administrator to run `createStandardInvestmentMemoTemplate` once.

## 8. Review email drafts safely

Suggested messages appear in **Action Queue**. They are never sent automatically.

1. Review the recipient, subject, and complete message body.
2. Correct any missing or inaccurate information.
3. Enter your name in **Approved By**.
4. Change **Status** to `Approved` only when the message is ready.
5. Confirm that **Create Gmail Drafts** is `TRUE` in **S456 Settings**.
6. Select **MSP Deal Watch → Process Approved Drafts**.
7. Open Gmail **Drafts**, perform a final review, and send manually.

After processing, the queue status changes to `Draft Created`. The system still does not send the email.

For normal operation, return **Create Gmail Drafts** to `FALSE` when draft creation is not required.

## 9. Dashboards and duplicate checks

- Use **MSP CRM → Refresh dashboard** for the weekly CRM summary.
- Use **MSP Deal Watch → Refresh Decision Dashboard** for deal analysis and decision metrics.
- Use **MSP CRM → Recalculate deal scores** after significant pipeline changes.
- Use **MSP CRM → Find possible duplicates** to identify opportunities that may refer to the same business.

Review possible duplicates manually before changing or removing any row.

## 10. Safety settings

Keep these values in **S456 Settings** unless you intentionally need the feature:

- **Create Gmail Drafts**: `FALSE` — prevents approved queue items from becoming Gmail drafts.
- **Auto Advance Pipeline**: `FALSE` — prevents automated stage changes.
- **Enable Scheduled Analysis**: `TRUE` — keeps daily analysis active.
- **Email Signature Name**: set this to the correct sender name.

Never treat an automated score, valuation, recommendation, or memo as final professional advice. Review the source information and obtain appropriate financial, legal, tax, cyber, and commercial advice before making a decision.

## 11. Backups

Before major changes:

1. Select **MSP Deal Watch → Create Backup**.
2. Confirm that a timestamped copy appears in the **Backups** folder inside **MSP Deal Watch Documents** in Google Drive.

## 12. Common problems

### Menus are missing

Refresh the spreadsheet. If needed, close it and open it again.

### Analysis says required data is missing

Complete **Score /100**, revenue, EBITDA, and recurring revenue for that deal, then run the analysis again.

### Gmail email was not imported

Confirm that the email has the `DealWatch` label, then use **MSP CRM → Sync Gmail only**. Check **Settings** if a different Gmail label has been configured.

### No Gmail draft was created

Check that:

- the queue item status is `Approved`;
- the recipient email address is present;
- **Create Gmail Drafts** is `TRUE`;
- you selected **Process Approved Drafts**.

### A function reports a permissions error

Ask the Google Workspace user who owns the system to run the action and approve the requested permissions.

### Results look out of date

Run the deal analysis again, then refresh the relevant dashboard.

## 13. Recommended routine

### Daily

1. Label new broker conversations `DealWatch`.
2. Review newly imported or updated deals.
3. Complete missing financial information.
4. Analyse priority deals.
5. Update due-diligence statuses.
6. Review the Action Queue and Gmail drafts.

### Weekly

1. Recalculate scores and check possible duplicates.
2. Refresh both dashboards.
3. Review overdue due-diligence items and follow-ups.
4. Run the health check.
5. Create a backup before major updates.

