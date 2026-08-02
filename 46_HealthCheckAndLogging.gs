/** Health checks and operational logging. */

function logS456_(fn, level, reference, message, details) {
  const sheet = getOrCreateSheetS456_('Automation Log');
  const h = getHeaderMapS456_(sheet);
  const row = new Array(sheet.getLastColumn()).fill('');
  const values = {
    'Timestamp': new Date(),
    'Function': fn,
    'Level': level,
    'Reference': reference || '',
    'Message': message || '',
    'Details': typeof details === 'string' ? details : safeJsonS456_(details)
  };
  Object.keys(values).forEach(k => { if (h[k]) row[h[k]-1] = values[k]; });
  sheet.appendRow(row);
}

function notifyS456_(title, message) {
  const notification = `${title}: ${message}`;
  console.log(notification);
  try {
    const spreadsheet = SpreadsheetApp.getActive();
    if (spreadsheet) spreadsheet.toast(String(message), String(title), 10);
  } catch (error) {
    console.log('Spreadsheet notification skipped: ' + error.message);
  }
}

function runS456HealthCheck() {
  const results = [];
  const requiredSheets = Object.keys(getS456SheetDefinitions_())
    .concat([getS456SheetNames_().SETTINGS]);
  requiredSheets.forEach(name => {
    results.push({
      check: `Sheet: ${name}`,
      status: SpreadsheetApp.getActive().getSheetByName(name) ? 'PASS' : 'FAIL'
    });
  });

  const pipeline = getOrCreatePipelineSheetS456_();
  const map = getHeaderMapS456_(pipeline);
  [
    'Committee Score','Recommendation','Fair Value','Suggested Offer',
    'DD Completion %','Investment Memo URL'
  ].forEach(header => {
    results.push({
      check: `Pipeline column: ${header}`,
      status: map[header] ? 'PASS' : 'FAIL'
    });
  });

  results.push({
    check: 'Investment Memo Template',
    status: getSettingS456_('Investment Memo Template ID','') ? 'CONFIGURED' : 'OPTIONAL'
  });

  console.log(JSON.stringify(results, null, 2));
  notifyS456_(
    'Health Check',
    results.map(result => `${result.status}: ${result.check}`).join('\n')
  );
  return results;
}
