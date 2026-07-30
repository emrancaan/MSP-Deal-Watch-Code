/** Drive structure helpers. */

function getOrCreateRootFolderS456_() {
  const name = String(getSettingS456_('Root Folder Name', 'MSP Deal Watch Documents'));
  const folders = DriveApp.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(name);
}

function getOrCreateChildFolderS456_(parent, name) {
  const folders = parent.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parent.createFolder(name);
}

function getOrCreateDealFolderS456_(deal) {
  const root = getOrCreateRootFolderS456_();
  const deals = getOrCreateChildFolderS456_(root, 'Deals');
  const folderName = sanitizeFilenameS456_(
    `${deal.reference || 'NO-REF'} - ${deal.company || 'Unknown Deal'}`
  );
  const folder = getOrCreateChildFolderS456_(deals, folderName);
  ['Due Diligence','Investment Memo','Offers','Legal','Financials','Customers','Technology','Cyber','Employees']
    .forEach(name => getOrCreateChildFolderS456_(folder, name));
  return folder;
}

function sanitizeFilenameS456_(value) {
  return String(value || 'Untitled').replace(/[\\/:*?"<>|#%{}]/g, '-').trim().slice(0,120);
}
