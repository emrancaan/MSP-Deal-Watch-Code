/**
 * MSP Deal Watch CRM — Unified Sprints 4, 5 & 6
 * One-click installer and schema migration.
 */

function installSprints456() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    installS456Sheets_();
    installS456Settings_();
    installS456PipelineColumns_();
    installS456Validations_();
    installS456DriveFolders_();
    installS456Triggers_();
    installS456Menu_();
    setS456Version_('6.0.0');
    SpreadsheetApp.flush();
    SpreadsheetApp.getUi().alert(
      'MSP Deal Watch',
      'Sprints 4, 5 and 6 installed successfully.',
      SpreadsheetApp.getUi().ButtonSet.OK
    );
  } finally {
    lock.releaseLock();
  }
}

function installS456Sheets_() {
  const definitions = getS456SheetDefinitions_();
  Object.keys(definitions).forEach(name => {
    const sheet = getOrCreateSheetS456_(name);
    ensureHeadersS456_(sheet, definitions[name]);
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, definitions[name].length);
  });
}

function installS456Settings_() {
  const sheet = getOrCreateSheetS456_('Settings');
  ensureHeadersS456_(sheet, ['Setting', 'Value', 'Description']);

  const defaults = [
    ['S456 Version', '6.0.0', 'Installed release version'],
    ['Root Folder Name', 'MSP Deal Watch Documents', 'Google Drive root folder'],
    ['Investment Memo Template ID', '', 'Google Doc template file ID'],
    ['Enable Scheduled Analysis', 'TRUE', 'Run automated opportunity analysis'],
    ['Enable Draft Queue', 'TRUE', 'Create drafts for review; never auto-send'],
    ['Analysis Hour', '7', 'Daily analysis hour, 0–23'],
    ['Dashboard Refresh Hour', '8', 'Daily dashboard refresh hour, 0–23'],
    ['Default Currency', 'GBP', 'Reporting currency'],
    ['Auto Advance Pipeline', 'FALSE', 'Advance stages only when explicitly enabled'],
    ['Create Gmail Drafts', 'FALSE', 'Create Gmail drafts after approval; never send']
  ];

  const existing = new Set(
    sheet.getLastRow() > 1
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues().flat().map(String)
      : []
  );

  defaults.forEach(row => {
    if (!existing.has(row[0])) sheet.appendRow(row);
  });
}

function installS456PipelineColumns_() {
  const sheet = getOrCreatePipelineSheetS456_();
  const required = [
    'Financial DD Score',
    'Customer DD Score',
    'Technical DD Score',
    'Cyber DD Score',
    'Management DD Score',
    'Vendor DD Score',
    'Legal DD Score',
    'Committee Score',
    'Recommendation',
    'Fair Value',
    'Suggested Offer',
    'Maximum Price',
    'Walk-Away Price',
    'DD Completion %',
    'Missing Documents',
    'Investment Memo URL',
    'Last Analysed',
    'Analysis Version'
  ];
  ensureHeadersS456_(sheet, required, true);
}

function installS456Validations_() {
  const queue = getOrCreateSheetS456_('Draft Queue');
  const headers = getHeaderMapS456_(queue);

  setColumnValidationS456_(queue, headers['Status'], [
    'Pending',
    'Ready for Review',
    'Approved',
    'Draft Created',
    'Sent',
    'Cancelled'
  ]);

  const checklist = getOrCreateSheetS456_('DD Checklist');
  const ddHeaders = getHeaderMapS456_(checklist);
  setColumnValidationS456_(checklist, ddHeaders['Status'], [
    'Missing',
    'Requested',
    'Received',
    'Under Review',
    'Approved',
    'Not Applicable'
  ]);

  const pipeline = getOrCreatePipelineSheetS456_();
  const pHeaders = getHeaderMapS456_(pipeline);
  setColumnValidationS456_(pipeline, pHeaders['Recommendation'], ['BUY', 'WATCH', 'PASS']);
}

function installS456DriveFolders_() {
  const root = getOrCreateRootFolderS456_();
  ['Templates', 'Deals', 'Exports', 'Backups', 'Logs'].forEach(name => {
    getOrCreateChildFolderS456_(root, name);
  });
}

function installS456Triggers_() {
  removeS456Triggers_();

  const analysisHour = Number(getSettingS456_('Analysis Hour', 7));
  const dashboardHour = Number(getSettingS456_('Dashboard Refresh Hour', 8));

  ScriptApp.newTrigger('runScheduledDealAnalysis')
    .timeBased()
    .everyDays(1)
    .atHour(Math.max(0, Math.min(23, analysisHour)))
    .create();

  ScriptApp.newTrigger('refreshDealDecisionDashboard')
    .timeBased()
    .everyDays(1)
    .atHour(Math.max(0, Math.min(23, dashboardHour)))
    .create();
}

function removeS456Triggers_() {
  const names = new Set(['runScheduledDealAnalysis', 'refreshDealDecisionDashboard']);
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (names.has(trigger.getHandlerFunction())) ScriptApp.deleteTrigger(trigger);
  });
}

function installS456Menu_() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('MSP Deal Watch')
      .addItem('Install / Upgrade Sprints 4–6', 'installSprints456')
      .addSeparator()
      .addItem('Analyse Selected Deal', 'analyseSelectedDeal')
      .addItem('Analyse All Deals', 'analyseAllDeals')
      .addItem('Refresh Decision Dashboard', 'refreshDealDecisionDashboard')
      .addItem('Create Memo for Selected Deal', 'createMemoForSelectedDeal')
      .addItem('Process Approved Drafts', 'processApprovedDraftQueue')
      .addSeparator()
      .addItem('Run Health Check', 'runS456HealthCheck')
      .addItem('Create Backup', 'createS456Backup')
      .addToUi();
  } catch (err) {
    console.log('Menu installation skipped: ' + err.message);
  }
}

function onOpenS456() {
  installS456Menu_();
}
