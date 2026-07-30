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
  const reference = deal.reference || deal.company;
  if (!reference) throw new Error('Deal reference or company is required.');

  const existing = sheet.getLastRow() > 1
    ? sheet.getRange(2, headers['Reference'], sheet.getLastRow() - 1, 1)
        .getValues().flat().map(String)
    : [];

  const checklist = getStandardDDChecklistS456_();
  checklist.forEach(([category, item]) => {
    if (existing.includes(String(reference)) &&
        checklistItemExistsS456_(sheet, headers, reference, item)) return;

    const row = new Array(sheet.getLastColumn()).fill('');
    row[headers['Date Created'] - 1] = new Date();
    row[headers['Company'] - 1] = deal.company || '';
    row[headers['Reference'] - 1] = reference;
    row[headers['Category'] - 1] = category;
    row[headers['Document / Check'] - 1] = item;
    row[headers['Status'] - 1] = 'Missing';
    row[headers['Last Updated'] - 1] = new Date();
    sheet.appendRow(row);
  });

  return buildMissingDocumentsChecklist_(deal);
}

function checklistItemExistsS456_(sheet, headers, reference, item) {
  if (sheet.getLastRow() < 2) return false;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn())
    .getValues();
  return rows.some(row =>
    String(row[headers['Reference'] - 1]) === String(reference) &&
    String(row[headers['Document / Check'] - 1]) === String(item)
  );
}

function buildMissingDocumentsChecklist_(deal) {
  const sheet = getOrCreateSheetS456_('DD Checklist');
  if (sheet.getLastRow() < 2) return [];
  const headers = getHeaderMapS456_(sheet);
  const reference = deal.reference || deal.company;
  const rows = sheet.getRange(2,1,sheet.getLastRow()-1,sheet.getLastColumn()).getValues();

  return rows
    .filter(row =>
      String(row[headers['Reference'] - 1]) === String(reference) &&
      ['Missing','Requested'].includes(String(row[headers['Status'] - 1]))
    )
    .map(row => ({
      category: row[headers['Category'] - 1],
      item: row[headers['Document / Check'] - 1],
      status: row[headers['Status'] - 1]
    }));
}

function calculateDDCompletionS456_(deal) {
  const sheet = getOrCreateSheetS456_('DD Checklist');
  if (sheet.getLastRow() < 2) return 0;
  const headers = getHeaderMapS456_(sheet);
  const reference = deal.reference || deal.company;
  const rows = sheet.getRange(2,1,sheet.getLastRow()-1,sheet.getLastColumn()).getValues()
    .filter(row => String(row[headers['Reference'] - 1]) === String(reference));

  if (!rows.length) return 0;
  const complete = rows.filter(row =>
    ['Received','Under Review','Approved','Not Applicable'].includes(
      String(row[headers['Status'] - 1])
    )
  ).length;
  return Math.round(complete / rows.length * 100);
}
