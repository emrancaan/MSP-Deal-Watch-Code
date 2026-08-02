/** MSP Deal Watch CRM - Sprint 3 */

function classifyDueDiligenceDocument_(filename, mimeType) {
  const normalizedName = normalize_(filename);
  const rules = [
    ['NDA', 'NDA', /nda|non disclosure|confidentiality/],
    ['Information Memorandum', 'Information Memorandum', /information memorandum|\bcim\b|\bim\b|teaser/],
    ['Financials', 'Financial Statements', /accounts|financial statements|annual report/],
    ['Financials', 'Profit & Loss', /profit and loss|p&l|management accounts/],
    ['Customers', 'Customer Schedule', /customer list|client list|customer concentration/],
    ['Employees', 'Employee Schedule', /employee list|staff list|headcount|org chart|tupe/],
    ['Contracts', 'Customer Contracts', /customer contract|msa|service agreement|sla/],
    ['Technology', 'Network Diagram', /network diagram|architecture diagram/],
    ['Technology', 'Technology Inventory', /asset register|technology inventory|hardware inventory|software inventory/],
    ['Cyber Security', 'Cyber Security Evidence', /iso27001|iso 27001|cyber essentials|soc2|penetration test|cyber insurance/],
    ['Legal', 'Legal Document', /litigation|legal|gdpr|privacy|intellectual property/],
    ['Offers', 'Offer / Heads of Terms', /offer|heads of terms|letter of intent|\bloi\b/]
  ];

  for (const [category, documentType, pattern] of rules) {
    if (pattern.test(normalizedName)) {
      return {
        category,
        documentType,
        confidence: 0.92,
        notes: `Classified from filename (${mimeType || 'unknown'})`
      };
    }
  }

  return {
    category: 'Other',
    documentType: 'Unclassified Document',
    confidence: 0.35,
    notes: 'No filename rule matched'
  };
}

function processDueDiligenceAttachment_(message, attachment, deal, attachmentIndex) {
  const classification = classifyDueDiligenceDocument_(
    attachment.getName(),
    attachment.getContentType()
  );
  const folder = getOrCreateDueDiligenceFolder_(deal, classification.category);
  const file = saveAttachmentToFolder_(
    attachment,
    folder,
    message.getId(),
    attachmentIndex
  );

  appendDueDiligenceRegisterRow_({
    dateReceived: message.getDate(),
    company: deal.company || '',
    reference: deal.reference || '',
    category: classification.category,
    documentType: classification.documentType,
    documentName: file.getName(),
    driveUrl: file.getUrl(),
    reviewStatus: 'Not reviewed',
    confidence: classification.confidence,
    notes: `${classification.notes}; Drive file ID: ${file.getId()}`,
    fileId: file.getId()
  });

  return {
    name: file.getName(),
    url: file.getUrl(),
    mimeType: file.getMimeType(),
    id: file.getId(),
    category: classification.category,
    documentType: classification.documentType,
    confidence: classification.confidence
  };
}

function appendDueDiligenceRegisterRow_(record) {
  if (record.fileId && dueDiligenceFileExists_(record.fileId)) return;

  const sheet = getSheet_(DW.SHEETS.DD);
  const headers = ensureHeaderRow_(sheet, [
    'Date Received',
    'Company / Opportunity',
    'Pipeline Ref',
    'Category',
    'Document Type',
    'Document Name',
    'Drive Link',
    'Review Status',
    'Classification Confidence',
    'Notes'
  ]);
  const row = new Array(headers.length).fill('');
  const values = {
    'Date Received': record.dateReceived,
    'Company / Opportunity': record.company,
    'Pipeline Ref': record.reference,
    'Category': record.category,
    'Document Type': record.documentType,
    'Document Name': record.documentName,
    'Drive Link': record.driveUrl,
    'Review Status': record.reviewStatus,
    'Classification Confidence': record.confidence,
    'Notes': record.notes
  };

  Object.keys(values).forEach(name => setByHeader_(row, headers, name, values[name]));
  sheet.appendRow(row);
}
