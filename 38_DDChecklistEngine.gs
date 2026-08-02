/** Due diligence checklist and missing-document intelligence. */

function getStandardDDChecklistS456_() {
  return [
    ['Corporate', 'Signed NDA'],
    ['Corporate', 'Information Memorandum'],
    ['Financial', 'Three years statutory accounts'],
    ['Financial', 'Latest management accounts'],
    ['Financial', 'Monthly revenue and EBITDA bridge'],
    ['Financial', 'Aged debtors and creditors'],
    ['Financial', 'Bank debt and director loan schedule'],
    ['Customers', 'Customer list and revenue concentration'],
    ['Customers', 'Churn and renewal schedule'],
    ['Customers', 'Material customer contracts and SLAs'],
    ['Employees', 'Employee schedule and salaries'],
    ['Employees', 'Organisation chart'],
    ['Employees', 'TUPE and employment dispute review'],
    ['Technology', 'Technology and asset inventory'],
    ['Technology', 'Network and systems architecture'],
    ['Technology', 'RMM, PSA, backup and security platform list'],
    ['Cyber', 'ISO 27001 / Cyber Essentials evidence'],
    ['Cyber', 'Penetration test and vulnerability reports'],
    ['Cyber', 'Incident response and disaster recovery plans'],
    ['Cyber', 'Cyber insurance'],
    ['Legal', 'IP ownership and licence review'],
    ['Legal', 'Litigation and claims schedule'],
    ['Legal', 'GDPR and data-processing review'],
    ['Commercial', 'Supplier and vendor contracts'],
    ['Transaction', 'Heads of Terms / LOI'],
    ['Transaction', 'Draft SPA and disclosure process']
  ];
}

function ensureChecklistForDeal_(deal) {
  const sheet = getOrCreateSheetS456_('DD Checklist');
  const headers = getHeaderMapS456_(sheet);
  requireHeadersS456_(headers, [
    'Date Created', 'Company', 'Reference', 'Category',
    'Document / Check', 'Status', 'Last Updated'
  ], 'DD Checklist');
  const reference = deal.reference || deal.company;
  if (!reference) throw new Error('Deal reference or company is required.');

  const existingRows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues()
    : [];
  const existingKeys = new Set(existingRows.map(row =>
    `${String(row[headers['Reference'] - 1])}|${String(row[headers['Document / Check'] - 1])}`
  ));

  const checklist = getStandardDDChecklistS456_();
  const rowsToAppend = [];
  checklist.forEach(([category, item]) => {
    if (existingKeys.has(`${String(reference)}|${String(item)}`)) return;

    const row = new Array(sheet.getLastColumn()).fill('');
    row[headers['Date Created'] - 1] = new Date();
    row[headers['Company'] - 1] = deal.company || '';
    row[headers['Reference'] - 1] = reference;
    row[headers['Category'] - 1] = category;
    row[headers['Document / Check'] - 1] = item;
    row[headers['Status'] - 1] = 'Missing';
    row[headers['Last Updated'] - 1] = new Date();
    rowsToAppend.push(row);
  });

  if (rowsToAppend.length) {
    sheet.getRange(
      sheet.getLastRow() + 1,
      1,
      rowsToAppend.length,
      sheet.getLastColumn()
    ).setValues(rowsToAppend);
  }

  return summarizeChecklistRowsS456_(
    existingRows.concat(rowsToAppend),
    headers,
    reference
  );
}

function buildMissingDocumentsChecklist_(deal) {
  return readChecklistSummaryS456_(deal).missing;
}

function calculateDDCompletionS456_(deal) {
  return readChecklistSummaryS456_(deal).completion;
}

function readChecklistSummaryS456_(deal) {
  const sheet = getOrCreateSheetS456_('DD Checklist');
  if (sheet.getLastRow() < 2) return { missing: [], completion: 0 };
  const headers = getHeaderMapS456_(sheet);
  requireHeadersS456_(headers, [
    'Reference', 'Category', 'Document / Check', 'Status'
  ], 'DD Checklist');
  const reference = deal.reference || deal.company;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
  return summarizeChecklistRowsS456_(rows, headers, reference);
}

function summarizeChecklistRowsS456_(rows, headers, reference) {
  const dealRows = rows.filter(row =>
    String(row[headers['Reference'] - 1]) === String(reference)
  );
  const missing = dealRows
    .filter(row => ['Missing', 'Requested'].includes(String(row[headers['Status'] - 1])))
    .map(row => ({
      category: row[headers['Category'] - 1],
      item: row[headers['Document / Check'] - 1],
      status: row[headers['Status'] - 1]
    }));

  if (!dealRows.length) return { missing, completion: 0 };
  const complete = dealRows.filter(row =>
    ['Received','Under Review','Approved','Not Applicable'].includes(
      String(row[headers['Status'] - 1])
    )
  ).length;
  return {
    missing,
    completion: Math.round(complete / dealRows.length * 100)
  };
}
