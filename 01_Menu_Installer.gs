/**
 * MSP Deal Watch CRM V2 — 01_Menu_Installer.gs
 * Modularised from the tested Version 2 source.
 */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('MSP CRM')
    .addItem('Run full CRM sync', 'runDealWatchV2')
    .addItem('Sync Gmail only', 'syncDealWatchGmail')
    .addItem('Refresh dashboard', 'refreshDealWatchDashboard')
    .addItem('Recalculate deal scores', 'recalculateAllDealScores')
    .addItem('Find possible duplicates', 'flagPossibleDuplicates')
    .addSeparator()
    .addItem('Install / repair Version 2', 'installDealWatchAutomationV2')
    .addItem('Remove Version 2 triggers', 'removeDealWatchTriggers')
    .addToUi();

  installS456Menu_();
}

function installDealWatchAutomationV2() {
  const lock = LockService.getDocumentLock();
  lock.waitLock(30000);

  try {
    validateRequiredSheets_();
    ensureSettings_();
    ensureV2Headers_();
    ensureRootFolder_();
    removeDealWatchTriggers();

    ScriptApp.newTrigger('runDealWatchV2')
      .timeBased()
      .everyHours(3)
      .create();

    const properties = PropertiesService.getDocumentProperties();
    properties.setProperties({
      DW_VERSION: DW.VERSION,
      DW_INSTALLED_AT: new Date().toISOString(),
      DW_LAST_GMAIL_SYNC_MS: String(Date.now() - 24 * 60 * 60 * 1000)
    }, false);
    properties.deleteProperty('DW_GMAIL_SCAN_CUTOFF_MS');
    properties.deleteProperty('DW_GMAIL_SCAN_OFFSET');
  } finally {
    lock.releaseLock();
  }

  runDealWatchV2();
  SpreadsheetApp.getActive().toast(
    'Version 2 installed. Gmail sync runs every 3 hours.',
    'MSP Deal Watch',
    8
  );
}

function removeDealWatchTriggers() {
  const names = new Set([
    'runDealWatchV2',
    'syncDealWatchGmail',
    'runDealWatchAutomation'
  ]);

  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (names.has(trigger.getHandlerFunction())) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
}

function runDealWatchV2() {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(1000)) return;

  try {
    validateRequiredSheets_();
    const stats = syncDealWatchGmail();
    recalculateAllDealScores();
    flagPossibleDuplicates();
    refreshDealWatchDashboard();

    PropertiesService.getDocumentProperties().setProperty(
      'DW_LAST_FULL_RUN',
      new Date().toISOString()
    );

    SpreadsheetApp.getActive().toast(
      `Processed ${stats.threads} thread(s), ${stats.messages} message(s), ${stats.attachments} attachment(s).${stats.backlogPending ? ' Gmail backlog remains and will continue on the next run.' : ''}`,
      'MSP Deal Watch V2',
      8
    );
  } catch (err) {
    logSystemError_(err);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

function validateRequiredSheets_() {
  const ss = SpreadsheetApp.getActive();
  const missing = Object.values(DW.SHEETS)
    .filter(name => !ss.getSheetByName(name));

  if (missing.length) {
    throw new Error(`Missing required sheet tab(s): ${missing.join(', ')}`);
  }
}
