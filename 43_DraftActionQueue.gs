/** Approval-based draft action queue. Never sends email automatically. */

function queueMissingDocumentsDraft_(analysis, recipient) {
  const items = analysis.missing.map(x => `• ${x.item}`).join('\n');
  const subject = `Due diligence information request — ${analysis.deal.company || analysis.deal.reference}`;
  const body = [
    `Dear ${recipient && recipient.name ? recipient.name : 'Sir/Madam'},`,
    '',
    `Thank you for the information provided regarding ${analysis.deal.company || analysis.deal.reference}.`,
    '',
    'To continue our review, please could you provide the following outstanding items:',
    '',
    items || '• No outstanding items currently recorded',
    '',
    'Please also confirm whether any listed item is unavailable or not applicable.',
    '',
    'Kind regards,',
    String(getSettingS456_('Email Signature Name', DW.DEFAULTS.SIGNATURE_NAME))
  ].join('\n');

  return queueDraftActionS456_({
    company: analysis.deal.company,
    reference: analysis.deal.reference,
    type: 'Missing Documents Request',
    recipient: recipient && recipient.email ? recipient.email : '',
    subject,
    body
  });
}

function queueDraftActionS456_(draft) {
  const sheet = getOrCreateSheetS456_(getS456SheetNames_().ACTION_QUEUE);
  const h = getHeaderMapS456_(sheet);
  const row = new Array(sheet.getLastColumn()).fill('');
  const values = {
    'Date Created': new Date(),
    'Company': draft.company || '',
    'Reference': draft.reference || '',
    'Draft Type': draft.type || '',
    'Recipient': draft.recipient || '',
    'Subject': draft.subject || '',
    'Draft Body': draft.body || '',
    'Status': 'Ready for Review',
    'Notes': draft.notes || ''
  };
  Object.keys(values).forEach(k => { if (h[k]) row[h[k]-1] = values[k]; });
  sheet.appendRow(row);
  return sheet.getLastRow();
}

function processApprovedDraftQueue() {
  if (String(getSettingS456_('Create Gmail Drafts', 'FALSE')).toUpperCase() !== 'TRUE') {
    throw new Error('Set "Create Gmail Drafts" to TRUE in Settings before processing.');
  }

  const sheet = getOrCreateSheetS456_(getS456SheetNames_().ACTION_QUEUE);
  if (sheet.getLastRow() < 2) return [];
  const h = getHeaderMapS456_(sheet);
  const rows = sheet.getRange(2,1,sheet.getLastRow()-1,sheet.getLastColumn()).getValues();
  const created = [];

  rows.forEach((row, i) => {
    if (String(row[h['Status']-1]) !== 'Approved') return;
    const recipient = String(row[h['Recipient']-1] || '').trim();
    const subject = String(row[h['Subject']-1] || '');
    const body = String(row[h['Draft Body']-1] || '');

    if (!recipient) {
      sheet.getRange(i+2,h['Notes']).setValue('Recipient missing');
      return;
    }

    const draft = GmailApp.createDraft(recipient, subject, body);
    sheet.getRange(i+2,h['Gmail Draft ID']).setValue(draft.getId());
    sheet.getRange(i+2,h['Status']).setValue('Draft Created');
    created.push(draft.getId());
  });

  return created;
}
