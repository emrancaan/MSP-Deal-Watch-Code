/** Spreadsheet menu links for the user and administrator documentation. */

function createDocumentationMenuS456_() {
  return SpreadsheetApp.getUi()
    .createMenu('Help & Documentation')
    .addItem('Open User Manual', 'openMSPDealWatchUserManual')
    .addItem('Open Administrator Guide', 'openMSPDealWatchAdministratorGuide')
    .addSeparator()
    .addItem('Refresh HELP Tab', 'refreshDocumentationHelpSheet');
}

function refreshDocumentationHelpSheet() {
  installDocumentationHelpSheetS456_();
  SpreadsheetApp.getActive().setActiveSheet(
    SpreadsheetApp.getActive().getSheetByName('HELP')
  );
  notifyS456_('Help & Documentation', 'The HELP tab has been refreshed.');
}

function installDocumentationHelpSheetS456_() {
  const sheet = getOrCreateSheetS456_('HELP');
  const values = [
    ['Document', 'Purpose', 'Open HTML Page From'],
    [
      'User Manual',
      'Daily instructions for CRM users',
      'MSP Deal Watch > Help & Documentation > Open User Manual'
    ],
    [
      'Administrator Guide',
      'Installation and maintenance instructions',
      'MSP Deal Watch > Help & Documentation > Open Administrator Guide'
    ]
  ];

  const range = sheet.getRange(1, 1, values.length, values[0].length);
  range.clearContent().setValues(values).setFontSize(12).setVerticalAlignment('middle');
  range.setWrap(true);
  sheet.getRange(1, 1, 1, values[0].length)
    .setFontWeight('bold')
    .setHorizontalAlignment('center')
    .setBackground('#e8f0fe');
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 190);
  sheet.setColumnWidth(2, 330);
  sheet.setColumnWidth(3, 460);
  sheet.setRowHeights(1, values.length, 38);
}

function openMSPDealWatchUserManual() {
  showDocumentationHtmlS456_('UserManual', 'MSP Deal Watch User Manual');
}

function openMSPDealWatchAdministratorGuide() {
  showDocumentationHtmlS456_(
    'AdministratorGuide',
    'MSP Deal Watch Administrator Guide'
  );
}

function showDocumentationHtmlS456_(fileName, title) {
  const html = HtmlService.createHtmlOutputFromFile(fileName)
    .setTitle(title)
    .setWidth(1100)
    .setHeight(760);
  SpreadsheetApp.getUi().showModalDialog(html, title);
}
