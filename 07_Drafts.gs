/**
 * MSP Deal Watch CRM V2 — 07_Drafts.gs
 * Modularised from the tested Version 2 source.
 */

function createDraftQueueItem_(match, message, classification) {
  const sheet = getSheet_(DW.SHEETS.DRAFTS);
  const header = ensureHeaderRow_(sheet, [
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

  if (draftExists_(message.getId())) return;

  const reply = buildDraftSuggestion_(match, message, classification);
  const row = new Array(header.length).fill('');

  setByHeader_(row, header, 'Created', new Date());
  setByHeader_(row, header, 'Company / Opportunity', match.company || '');
  setByHeader_(row, header, 'To', message.getFrom());
  setByHeader_(row, header, 'Subject', `Re: ${message.getSubject()}`);
  setByHeader_(row, header, 'Draft Reply', reply);
  setByHeader_(row, header, 'Reason', classification.type);
  setByHeader_(row, header, 'Pipeline Ref', match.ref || '');
  setByHeader_(row, header, 'Approval Status', 'Awaiting user approval');
  setByHeader_(row, header, 'Gmail Message ID', message.getId());

  sheet.appendRow(row);
}

function buildDraftSuggestion_(match, message, classification) {
  const company = match.company || 'the opportunity';
  const greetingName = extractSenderName_(message.getFrom());
  const greeting = greetingName ? `Dear ${greetingName},` : 'Hello,';

  const bodyByType = {
    'NDA request':
      `Thank you for sending the confidentiality documentation regarding ${company}. I will review it and return the completed document shortly.`,
    'Information Memorandum':
      `Thank you for sending the Information Memorandum for ${company}. I will review the business, financial information and transaction considerations and come back with any initial questions.`,
    'Buyer qualification':
      `Thank you. I will review and complete the requested buyer qualification information. Please let me know whether you require a particular format for proof of funds or acquisition funding evidence.`,
    'Meeting request':
      `Thank you for suggesting a discussion regarding ${company}. I am interested in progressing the opportunity and will confirm suitable availability after reviewing the proposed times.`,
    'Delivery failure':
      `This item requires a verified alternative contact address. No reply should be sent to the failed address.`,
    'Document received':
      `Thank you for sending the documents relating to ${company}. I will review them and return with any initial questions.`,
    'General correspondence':
      `Thank you for your response regarding ${company}. I remain interested in exploring the opportunity and will review the information provided before replying in detail.`
  };

  return [
    greeting,
    '',
    bodyByType[classification.type] || bodyByType['General correspondence'],
    '',
    getSettings_().ownerOperatorParagraph,
    '',
    'Kind regards,',
    getSettings_().emailSignatureName
  ].join('\n');
}

function draftExists_(messageId) {
  return valueExistsInSheet_(DW.SHEETS.DRAFTS, 'Gmail Message ID', messageId);
}
