# MSP Deal Watch Developer Toolkit

Copy these files into the folder that already contains your numbered `.gs` modules.

## 1. Link the folder to Apps Script

In Apps Script, open **Project Settings** and copy the **Script ID**.

In PowerShell:

```powershell
Copy-Item .clasp.example.json .clasp.json
notepad .clasp.json
```

Replace the placeholder with the Script ID and save.

## 2. Install the local clasp dependency

```powershell
npm install
```

This avoids relying on the Windows global PATH. All npm commands use the project-local clasp installation.

## 3. Validate

```powershell
npm run validate
```

The validator checks:

- duplicate function names;
- duplicate top-level constants;
- required CRM functions;
- `.clasp.json`;
- `appsscript.json`.

## 4. Check the linked project

```powershell
npm run status
```

## 5. Deploy safely

```powershell
npm run deploy
```

This validates the code, creates a timestamped backup, and then runs `clasp push`.

## 6. Open Apps Script

```powershell
npm run open
```

After deployment, manually test:

1. `recalculateAllDealScores`
2. `refreshDealWatchDashboard`
3. `flagPossibleDuplicates`
4. `syncDealWatchGmail`

Do not rerun `installDealWatchAutomationV2` unless the installed trigger is missing or you deliberately want to rebuild it.
