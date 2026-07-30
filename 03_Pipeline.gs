/**
 * MSP Deal Watch CRM V2 — 03_Pipeline.gs
 * Modularised from the tested Version 2 source.
 */

function updatePipelineFromMessage_(rowNumber, direction, classification, date, files) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  const header = headerMap_(values);

  const updates = {};

  if (direction === 'Incoming') {
    updates['Reply Received'] = 'Yes';
    updates['Current Status'] = classification.status;
    updates['Next Action'] = nextActionForClassification_(classification.type);
    updates['Next Follow-up'] = addDays_(date, 3);
  } else {
    updates['Initial Email Sent'] = 'Yes';
    updates['Next Follow-up'] = addDays_(date, getSettings_().followUpDays);
  }

  if (files.length) {
    const existing = sheet
      .getRange(rowNumber, header['Notes'] + 1)
      .getDisplayValue();
    const names = files.map(file => file.name).join(', ');
    updates['Notes'] = `${existing}${existing ? '\n' : ''}Documents saved: ${names}`;
  }

  Object.keys(updates).forEach(name => {
    if (header[name] === undefined) return;
    sheet.getRange(rowNumber, header[name] + 1).setValue(updates[name]);
  });
}

function nextActionForClassification_(type) {
  const actions = {
    'Delivery failure': 'Find and verify an alternative contact address',
    'NDA request': 'Review and complete NDA',
    'NDA completed': 'Request or await Information Memorandum',
    'Information Memorandum': 'Review IM and financial information',
    'Buyer qualification': 'Complete buyer profile and funding information',
    'Meeting request': 'Review proposed meeting and approve response',
    'Document received': 'Review attached documents',
    'Seller response': 'Review incoming email and approve draft response',
    'General correspondence': 'Review incoming email and approve draft response'
  };
  return actions[type] || 'Review correspondence';
}

function findPipelineRowByCompanyOrRef_(company, ref) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return null;

  const header = headerMap_(values[0]);
  const companyKey = normalizeCompany_(company);
  const refKey = normalize_(ref);

  for (let i = 1; i < values.length; i++) {
    const rowCompany = normalizeCompany_(
      valueByHeader_(values[i], header, 'Company / Opportunity')
    );
    const rowRef = normalize_(
      valueByHeader_(values[i], header, 'Listing Ref / URL')
    );

    if (companyKey && rowCompany === companyKey) return i + 1;
    if (refKey && rowRef.includes(refKey)) return i + 1;
  }

  return null;
}

function flagPossibleDuplicates() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 3) return;

  const header = headerMap_(values[0]);
  const notesCol = header['Notes'];
  if (notesCol === undefined) return;

  const keys = new Map();

  for (let i = 1; i < values.length; i++) {
    const company = normalizeCompany_(
      valueByHeader_(values[i], header, 'Company / Opportunity')
    );
    const ref = normalize_(
      valueByHeader_(values[i], header, 'Listing Ref / URL')
    );

    const key = ref.length >= 6 ? ref : company;
    if (!key) continue;

    if (!keys.has(key)) keys.set(key, []);
    keys.get(key).push(i + 1);
  }

  keys.forEach(rows => {
    if (rows.length < 2) return;

    rows.forEach(rowNumber => {
      const cell = sheet.getRange(rowNumber, notesCol + 1);
      const oldValue = cell.getDisplayValue();
      const warning = `POSSIBLE DUPLICATE: also appears on row(s) ${rows.filter(r => r !== rowNumber).join(', ')}`;

      if (!oldValue.includes('POSSIBLE DUPLICATE:')) {
        cell.setValue(`${oldValue}${oldValue ? '\n' : ''}${warning}`);
      }
    });
  });
}
