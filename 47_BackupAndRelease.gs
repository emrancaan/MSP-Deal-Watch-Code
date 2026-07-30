/** Sprint 6 backup, release and rollback support. */

function createS456Backup() {
  const ss = SpreadsheetApp.getActive();
  const root = getOrCreateRootFolderS456_();
  const backupFolder = getOrCreateChildFolderS456_(root, 'Backups');
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd-HHmmss');
  const copy = DriveApp.getFileById(ss.getId())
    .makeCopy(`${ss.getName()} Backup ${stamp}`, backupFolder);
  logS456_('createS456Backup', 'INFO', '', 'Backup created', copy.getUrl());
  SpreadsheetApp.getUi().alert('Backup created:\n' + copy.getUrl());
  return copy.getUrl();
}

function uninstallS456TriggersOnly() {
  removeS456Triggers_();
  SpreadsheetApp.getUi().alert('Sprint 4–6 scheduled triggers removed.');
}
