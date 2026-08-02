/**
 * MSP Deal Watch CRM V2 — 09_Logging_Settings.gs
 * Modularised from the tested Version 2 source.
 */

function logCommunication_(item) {
  const sheet = getSheet_(DW.SHEETS.COMMS);
  const header = ensureHeaderRow_(sheet, [
    'Date / Time',
    'Direction',
    'Company / Opportunity',
    'Contact',
    'Subject',
    'Summary',
    'Gmail Message ID',
    'Gmail Thread ID',
    'Pipeline Ref',
    'Classification',
    'Attachment Links'
  ]);

  const row = new Array(header.length).fill('');
  setByHeader_(row, header, 'Date / Time', item.timestamp);
  setByHeader_(row, header, 'Direction', item.direction);
  setByHeader_(row, header, 'Company / Opportunity', item.company);
  setByHeader_(row, header, 'Contact', item.contact);
  setByHeader_(row, header, 'Subject', item.subject);
  setByHeader_(row, header, 'Summary', item.summary);
  setByHeader_(row, header, 'Gmail Message ID', item.messageId);
  setByHeader_(row, header, 'Gmail Thread ID', item.threadId);
  setByHeader_(row, header, 'Pipeline Ref', item.pipelineRef);
  setByHeader_(row, header, 'Classification', item.classification);
  setByHeader_(row, header, 'Attachment Links', item.attachmentLinks);
  sheet.appendRow(row);
}

function logDueDiligenceDocument_(match, file, date, classification) {
  const sheet = getSheet_(DW.SHEETS.DD);
  const header = ensureHeaderRow_(sheet, [
    'Date Received',
    'Company / Opportunity',
    'Document Type',
    'Document Name',
    'Drive Link',
    'Pipeline Ref',
    'Review Status',
    'Notes'
  ]);

  if (dueDiligenceFileExists_(file.id)) return;

  const row = new Array(header.length).fill('');
  setByHeader_(row, header, 'Date Received', date);
  setByHeader_(row, header, 'Company / Opportunity', match.company || '');
  setByHeader_(row, header, 'Document Type', classification.type);
  setByHeader_(row, header, 'Document Name', file.name);
  setByHeader_(row, header, 'Drive Link', file.url);
  setByHeader_(row, header, 'Pipeline Ref', match.ref || '');
  setByHeader_(row, header, 'Review Status', 'Not reviewed');
  setByHeader_(row, header, 'Notes', `Drive file ID: ${file.id}`);
  sheet.appendRow(row);
}

function communicationExists_(messageId) {
  return valueExistsInSheet_(DW.SHEETS.COMMS, 'Gmail Message ID', messageId);
}

function dueDiligenceFileExists_(fileId) {
  const sheet = getSheet_(DW.SHEETS.DD);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return false;

  const header = headerMap_(values[0]);
  const notesCol = header['Notes'];
  if (notesCol === undefined) return false;

  return values.slice(1).some(row =>
    String(row[notesCol] || '').includes(fileId)
  );
}

function valueExistsInSheet_(sheetName, headerName, value) {
  const sheet = getSheet_(sheetName);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return false;

  const header = headerMap_(values[0]);
  const col = header[headerName];
  if (col === undefined) return false;

  return values.slice(1).some(row => String(row[col]) === String(value));
}

function logSystemError_(err) {
  try {
    const sheet = getSheet_(DW.SHEETS.COMMS);
    const header = ensureHeaderRow_(sheet, [
      'Date / Time',
      'Direction',
      'Company / Opportunity',
      'Contact',
      'Subject',
      'Summary',
      'Gmail Message ID',
      'Gmail Thread ID',
      'Pipeline Ref',
      'Classification',
      'Attachment Links'
    ]);

    const row = new Array(header.length).fill('');
    setByHeader_(row, header, 'Date / Time', new Date());
    setByHeader_(row, header, 'Direction', 'System');
    setByHeader_(row, header, 'Subject', 'Automation error');
    setByHeader_(row, header, 'Summary', `${err.name || 'Error'}: ${err.message || err}`);
    setByHeader_(row, header, 'Classification', 'System error');
    sheet.appendRow(row);
  } catch (secondaryError) {
    console.error(secondaryError);
  }
}

function ensureV2Headers_() {
  ensureHeaderRow_(getSheet_(DW.SHEETS.COMMS), [
    'Date / Time',
    'Direction',
    'Company / Opportunity',
    'Contact',
    'Subject',
    'Summary',
    'Gmail Message ID',
    'Gmail Thread ID',
    'Pipeline Ref',
    'Classification',
    'Attachment Links'
  ]);

  ensureHeaderRow_(getSheet_(DW.SHEETS.DD), [
    'Date Received',
    'Company / Opportunity',
    'Document Type',
    'Document Name',
    'Drive Link',
    'Pipeline Ref',
    'Review Status',
    'Notes'
  ]);

  ensureHeaderRow_(getSheet_(DW.SHEETS.DRAFTS), [
    'Created',
    'Company / Opportunity',
    'To',
    'Subject',
    'Draft Reply',
    'Reason',
    'Pipeline Ref',
    'Approval Status',
    'Gmail Message ID'
  ]);
}

function ensureSettings_() {
  const sheet = getSheet_(DW.SHEETS.SETTINGS);
  const values = sheet.getDataRange().getDisplayValues();
  const existing = new Set(values.map(row => String(row[0] || '').trim()));

  const rows = [
    ['Gmail Label', DW.DEFAULTS.LABEL, 'Label applied to acquisition correspondence'],
    ['Time Zone', DW.TZ, 'Date formatting and trigger timezone'],
    ['Save Attachments', true, 'Save supported DealWatch attachments to Drive'],
    ['Drive Folder Name', DW.DEFAULTS.ROOT_FOLDER, 'Root Drive folder'],
    ['High Priority Score', DW.DEFAULTS.HIGH_PRIORITY_SCORE, 'High-priority threshold'],
    ['Follow-up Days', DW.DEFAULTS.FOLLOW_UP_DAYS, 'Default follow-up interval'],
    ['Gmail Lookback Days', DW.DEFAULTS.GMAIL_LOOKBACK_DAYS, 'Initial Gmail lookback'],
    ['Max Threads Per Run', DW.DEFAULTS.MAX_THREADS_PER_RUN, 'Gmail processing limit'],
    ['Require Approval Before Reply', true, 'Never auto-send replies'],
    ['Email Signature Name', DW.DEFAULTS.SIGNATURE_NAME, 'Name appended to generated drafts'],
    [
      'Owner-Operator Paragraph',
      'My intention is to become an owner-operator, working closely with the existing owner during an agreed transition period to ensure continuity for customers, employees and suppliers while accelerating future growth through operational improvements and AI-enabled service innovation.',
      'Inserted into appropriate draft replies'
    ]
  ];

  rows.forEach(row => {
    if (!existing.has(row[0])) sheet.appendRow(row);
  });
}

function getSettings_() {
  const sheet = getSheet_(DW.SHEETS.SETTINGS);
  const values = sheet.getDataRange().getValues();
  const map = {};

  values.forEach(row => {
    const key = String(row[0] || '').trim();
    if (key) map[key] = row[1];
  });

  return {
    gmailLabel: String(map['Gmail Label'] || DW.DEFAULTS.LABEL),
    timeZone: String(map['Time Zone'] || DW.TZ),
    saveAttachments: toBoolean_(map['Save Attachments'], DW.DEFAULTS.SAVE_ATTACHMENTS),
    driveFolderName: String(map['Drive Folder Name'] || DW.DEFAULTS.ROOT_FOLDER),
    highPriorityScore: Number(map['High Priority Score'] || DW.DEFAULTS.HIGH_PRIORITY_SCORE),
    followUpDays: Number(map['Follow-up Days'] || DW.DEFAULTS.FOLLOW_UP_DAYS),
    gmailLookbackDays: Number(map['Gmail Lookback Days'] || DW.DEFAULTS.GMAIL_LOOKBACK_DAYS),
    maxThreadsPerRun: Number(map['Max Threads Per Run'] || DW.DEFAULTS.MAX_THREADS_PER_RUN),
    requireApprovalBeforeReply: toBoolean_(map['Require Approval Before Reply'], true),
    emailSignatureName: String(map['Email Signature Name'] || DW.DEFAULTS.SIGNATURE_NAME),
    ownerOperatorParagraph: String(map['Owner-Operator Paragraph'] || '')
  };
}
