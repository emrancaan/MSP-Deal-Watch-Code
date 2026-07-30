/** Shared schema, configuration and sheet helpers. */

function getS456SheetDefinitions_() {
  return {
    'DD Checklist': [
      'Date Created','Company','Reference','Category','Document / Check',
      'Status','Owner','Due Date','Drive URL','Notes','Last Updated'
    ],
    'Deal Analysis': [
      'Date Analysed','Company','Reference','Acquisition Score',
      'Financial DD','Customer DD','Technical DD','Cyber DD',
      'Management DD','Vendor DD','Legal DD','Committee Score',
      'Recommendation','Fair Value','Suggested Offer','Maximum Price',
      'Walk-Away Price','DD Completion %','Key Risks','Analysis Version'
    ],
    'Draft Queue': [
      'Date Created','Company','Reference','Draft Type','Recipient',
      'Subject','Draft Body','Status','Approved By','Gmail Draft ID',
      'Sent Date','Notes'
    ],
    'Deal Timeline': [
      'Date','Company','Reference','Event Type','Event','Source','Link'
    ],
    'Automation Log': [
      'Timestamp','Function','Level','Reference','Message','Details'
    ],
    'Release Log': [
      'Installed At','Version','Installed By','Notes'
    ],
    'Dashboard': ['Metric','Value','Updated At']
  };
}

function getOrCreateSheetS456_(name) {
  const ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function getOrCreatePipelineSheetS456_() {
  const candidates = ['Deal Pipeline', 'Pipeline', 'Deals'];
  const ss = SpreadsheetApp.getActive();
  for (const name of candidates) {
    const sheet = ss.getSheetByName(name);
    if (sheet) return sheet;
  }
  const sheet = ss.insertSheet('Deal Pipeline');
  sheet.appendRow([
    'Date Added','Company / Opportunity','Reference','Broker','Stage',
    'Turnover','EBITDA','Asking Price','Recurring Revenue %','Score /100'
  ]);
  return sheet;
}

function ensureHeadersS456_(sheet, requiredHeaders, appendOnly) {
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    return;
  }

  const width = Math.max(sheet.getLastColumn(), 1);
  const existing = sheet.getRange(1, 1, 1, width).getValues()[0].map(String);
  const missing = requiredHeaders.filter(h => !existing.includes(h));

  if (missing.length) {
    const start = existing.length + 1;
    sheet.getRange(1, start, 1, missing.length).setValues([missing]);
  }
}

function getHeaderMapS456_(sheet) {
  const headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1))
    .getValues()[0].map(String);
  const map = {};
  headers.forEach((header, index) => {
    if (header) map[header] = index + 1;
  });
  return map;
}

function setColumnValidationS456_(sheet, column, values) {
  if (!column) return;
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, column, Math.max(sheet.getMaxRows() - 1, 1), 1)
    .clearDataValidations()
    .setDataValidation(rule);
}

function getSettingS456_(name, fallback) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('Settings');
  if (!sheet || sheet.getLastRow() < 2) return fallback;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  const row = values.find(r => String(r[0]).trim() === name);
  return row ? row[1] : fallback;
}

function setSettingS456_(name, value) {
  const sheet = getOrCreateSheetS456_('Settings');
  ensureHeadersS456_(sheet, ['Setting','Value','Description']);
  const values = sheet.getLastRow() > 1
    ? sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues().flat()
    : [];
  const index = values.findIndex(v => String(v).trim() === name);
  if (index >= 0) sheet.getRange(index + 2, 2).setValue(value);
  else sheet.appendRow([name, value, '']);
}

function setS456Version_(version) {
  setSettingS456_('S456 Version', version);
  getOrCreateSheetS456_('Release Log')
    .appendRow([new Date(), version, Session.getActiveUser().getEmail(), 'Unified install']);
}

function getPipelineIdentityS456_(rowObject) {
  return {
    company: rowObject['Company / Opportunity'] || rowObject['Company'] || '',
    reference: rowObject['Reference'] || rowObject['Pipeline Ref'] || '',
    broker: rowObject['Broker'] || ''
  };
}

function rowToObjectS456_(headers, row) {
  const obj = {};
  headers.forEach((header, i) => obj[header] = row[i]);
  return obj;
}

function parseNumberS456_(value) {
  if (typeof value === 'number') return value;
  if (value === null || value === undefined || value === '') return 0;
  const text = String(value).toLowerCase().replace(/[,£€$%\s]/g, '');
  let multiplier = 1;
  if (text.endsWith('m')) multiplier = 1000000;
  else if (text.endsWith('k')) multiplier = 1000;
  return (parseFloat(text) || 0) * multiplier;
}

function normalizePercentS456_(value) {
  const number = parseNumberS456_(value);
  return number > 0 && number <= 1 ? number * 100 : number;
}

function safeJsonS456_(value) {
  try { return JSON.stringify(value); } catch (err) { return String(value); }
}
