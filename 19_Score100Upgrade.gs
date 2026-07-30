/**
 * MSP Deal Watch CRM — Score 100 schema and formatting repair.
 */

function installScore100Upgrade() {
  ensureScore100Headers_();
  recalculateAllDealScores100();
  repairScore100NumberFormats();
  refreshDealWatchDashboard();

  SpreadsheetApp.getActive().toast(
    '100-point scoring installed and number formats repaired.',
    'MSP Deal Watch',
    8
  );
}

function ensureScore100Headers_() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const headers = sheet
    .getRange(1, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0]
    .map(String);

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

  const missing = required.filter(
    name => !headers.includes(name)
  );

  if (!missing.length) return;

  const oldLastColumn = sheet.getLastColumn();
  sheet.insertColumnsAfter(oldLastColumn, missing.length);

  sheet
    .getRange(1, oldLastColumn + 1, 1, missing.length)
    .setValues([missing])
    .setFontWeight('bold')
    .setWrap(true);
}

function repairScore100NumberFormats() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const headers = sheet
    .getRange(1, 1, 1, sheet.getLastColumn())
    .getDisplayValues()[0];

  const integerColumns = [
    'Score / 100',
    'Financial Score',
    'Strategic Score',
    'Recurring Score',
    'Growth Score',
    'Structure Score',
    'Risk Score'
  ];

  const decimalColumns = [
    'Score / 10'
  ];

  const rowCount = Math.max(sheet.getMaxRows() - 1, 1);

  integerColumns.forEach(name => {
    const index = headers.indexOf(name);
    if (index < 0) return;

    sheet
      .getRange(2, index + 1, rowCount, 1)
      .setNumberFormat('0');
  });

  decimalColumns.forEach(name => {
    const index = headers.indexOf(name);
    if (index < 0) return;

    sheet
      .getRange(2, index + 1, rowCount, 1)
      .setNumberFormat('0.0');
  });

  const confidenceIndex = headers.indexOf('Broker Confidence');

  if (confidenceIndex >= 0) {
    sheet
      .getRange(2, confidenceIndex + 1, rowCount, 1)
      .setNumberFormat('0%');
  }

  SpreadsheetApp.getActive().toast(
    'Score columns formatted as numbers.',
    'MSP Deal Watch',
    6
  );
}
