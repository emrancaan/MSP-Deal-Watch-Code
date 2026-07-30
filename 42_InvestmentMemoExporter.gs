/** Google Docs investment memo export. */

function createMemoForSelectedDeal() {
  const pipeline = getOrCreatePipelineSheetS456_();
  const row = pipeline.getActiveRange().getRow();
  if (row < 2) throw new Error('Select a deal row first.');
  const analysis = analysePipelineRowS456_(pipeline, row);
  const url = exportInvestmentMemo_(analysis);
  const map = getHeaderMapS456_(pipeline);
  if (map['Investment Memo URL']) pipeline.getRange(row,map['Investment Memo URL']).setValue(url);
  SpreadsheetApp.getUi().alert('Investment memo created:\n' + url);
  return url;
}

function exportInvestmentMemo_(analysis) {
  const templateId = String(getSettingS456_('Investment Memo Template ID', '')).trim();
  const dealFolder = getOrCreateDealFolderS456_(analysis.deal);
  const memoFolder = getOrCreateChildFolderS456_(dealFolder, 'Investment Memo');
  let docFile;

  if (templateId) {
    const template = DriveApp.getFileById(templateId);
    docFile = template.makeCopy(
      `${analysis.deal.reference || analysis.deal.company} Investment Memo`,
      memoFolder
    );
  } else {
    const doc = DocumentApp.create(
      `${analysis.deal.reference || analysis.deal.company} Investment Memo`
    );
    docFile = DriveApp.getFileById(doc.getId());
    memoFolder.addFile(docFile);
    try { DriveApp.getRootFolder().removeFile(docFile); } catch (err) {}
    buildDefaultMemoDocumentS456_(doc, analysis);
    return doc.getUrl();
  }

  const doc = DocumentApp.openById(docFile.getId());
  replaceMemoPlaceholdersS456_(doc, analysis);
  doc.saveAndClose();
  return doc.getUrl();
}

function replaceMemoPlaceholdersS456_(doc, a) {
  const body = doc.getBody();
  const replacements = {
    '{{Company}}': a.deal.company || '',
    '{{Reference}}': a.deal.reference || '',
    '{{Score100}}': String(a.acquisitionScore || 0),
    '{{CommitteeScore}}': String(a.committee.total),
    '{{CommitteeDecision}}': a.committee.recommendation,
    '{{FairValue}}': formatGBP456_(a.valuation.fairValue),
    '{{SuggestedOffer}}': formatGBP456_(a.valuation.suggestedOffer),
    '{{MaximumPrice}}': formatGBP456_(a.valuation.maximumPrice),
    '{{WalkAwayPrice}}': formatGBP456_(a.valuation.walkAwayPrice),
    '{{DDCompletion}}': a.ddCompletion + '%',
    '{{FinancialRisk}}': a.financial.risk,
    '{{CustomerRisk}}': a.customer.risk,
    '{{TechnicalRisk}}': a.technical.risk,
    '{{CyberRisk}}': a.cyber.risk,
    '{{ManagementRisk}}': a.management.risk,
    '{{VendorRisk}}': a.vendor.risk,
    '{{LegalRisk}}': a.legal.risk,
    '{{KeyRisks}}': a.keyRisks.map(x => '• ' + x).join('\n'),
    '{{MissingDocuments}}': a.missing.map(x => '• ' + x.item).join('\n'),
    '{{Recommendation}}': a.committee.recommendation,
    '{{AnalysedAt}}': Utilities.formatDate(a.analysedAt, Session.getScriptTimeZone(), 'dd MMM yyyy HH:mm')
  };

  Object.keys(replacements).forEach(key => {
    body.replaceText(escapeRegexS456_(key), String(replacements[key]));
  });
  // doc.saveAndClose();
}

function buildDefaultMemoDocumentS456_(doc, a) {
  const body = doc.getBody();
  body.clear();
  body.appendParagraph('MSP DEAL WATCH — INVESTMENT MEMO')
    .setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph(`${a.deal.company || 'Unknown Target'} (${a.deal.reference || 'No reference'})`)
    .setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph(`Recommendation: ${a.committee.recommendation}`);
  body.appendParagraph(`Committee Score: ${a.committee.total}/100`);
  body.appendParagraph(`DD Completion: ${a.ddCompletion}%`);
  body.appendParagraph('Valuation').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph(`Fair value: ${formatGBP456_(a.valuation.fairValue)}`);
  body.appendParagraph(`Suggested offer: ${formatGBP456_(a.valuation.suggestedOffer)}`);
  body.appendParagraph(`Maximum price: ${formatGBP456_(a.valuation.maximumPrice)}`);
  body.appendParagraph(`Walk-away price: ${formatGBP456_(a.valuation.walkAwayPrice)}`);
  body.appendParagraph('Due Diligence').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  [
    ['Financial', a.financial],
    ['Customer', a.customer],
    ['Technical', a.technical],
    ['Cyber', a.cyber],
    ['Management', a.management],
    ['Vendor', a.vendor],
    ['Legal', a.legal]
  ].forEach(([name, engine]) => body.appendParagraph(`${name}: ${engine.score}/100 — ${engine.risk}`));
  body.appendParagraph('Key Risks').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  (a.keyRisks.length ? a.keyRisks : ['No material risks recorded']).forEach(x => body.appendListItem(x));
  body.appendParagraph('Missing Documents').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  (a.missing.length ? a.missing.map(x => x.item) : ['No missing items recorded']).forEach(x => body.appendListItem(x));
  doc.saveAndClose();
}

function escapeRegexS456_(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatGBP456_(value) {
  return '£' + Math.round(Number(value || 0)).toLocaleString('en-GB');
}
