function installScore100Upgrade() {
  ensureScore100Headers_();
  recalculateAllDealScores100();
  refreshDealWatchDashboard();
  SpreadsheetApp.getActive().toast('100-point scoring installed.', 'MSP Deal Watch', 8);
}

function ensureScore100Headers_() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0].map(String);

  const required = [
    'Score / 100',
    'Financial Score',
    'Strategic Score',
    'Recurring Score',
    'Growth Score',
    'Structure Score',
    'Risk Score',
    'Parser',
    'Broker Confidence'
  ];

  const missing = required.filter(name => !headers.includes(name));
  if (!missing.length) return;

  sheet.insertColumnsAfter(sheet.getLastColumn(), missing.length);
  sheet.getRange(1, sheet.getLastColumn() - missing.length + 1, 1, missing.length)
    .setValues([missing])
    .setFontWeight('bold')
    .setWrap(true);
}
