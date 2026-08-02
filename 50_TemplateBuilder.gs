/** Optional helper to create a standard Investment Memo Google Docs template. */

function createStandardInvestmentMemoTemplate() {
  const root = getOrCreateRootFolderS456_();
  const templates = getOrCreateChildFolderS456_(root, 'Templates');
  const doc = DocumentApp.create('Investment Memo Template');
  const file = DriveApp.getFileById(doc.getId());
  templates.addFile(file);
  try { DriveApp.getRootFolder().removeFile(file); } catch (err) {}

  const body = doc.getBody();
  body.clear();
  body.appendParagraph('MSP DEAL WATCH — INVESTMENT MEMO')
    .setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph('{{Company}} — {{Reference}}')
    .setHeading(DocumentApp.ParagraphHeading.HEADING1);
  body.appendParagraph('Executive Decision').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Recommendation: {{CommitteeDecision}}');
  body.appendParagraph('Committee score: {{CommitteeScore}}/100');
  body.appendParagraph('Acquisition score: {{Score100}}/100');
  body.appendParagraph('Due diligence completion: {{DDCompletion}}');

  body.appendParagraph('Valuation').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Fair value: {{FairValue}}');
  body.appendParagraph('Suggested offer: {{SuggestedOffer}}');
  body.appendParagraph('Maximum price: {{MaximumPrice}}');
  body.appendParagraph('Walk-away price: {{WalkAwayPrice}}');

  body.appendParagraph('Due Diligence Risk').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('Financial: {{FinancialRisk}}');
  body.appendParagraph('Customer: {{CustomerRisk}}');
  body.appendParagraph('Technical: {{TechnicalRisk}}');
  body.appendParagraph('Cyber: {{CyberRisk}}');
  body.appendParagraph('Management: {{ManagementRisk}}');
  body.appendParagraph('Vendor: {{VendorRisk}}');
  body.appendParagraph('Legal: {{LegalRisk}}');

  body.appendParagraph('Key Risks').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('{{KeyRisks}}');

  body.appendParagraph('Missing Documents').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('{{MissingDocuments}}');

  body.appendParagraph('Conclusion').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendParagraph('{{Recommendation}}');
  body.appendParagraph('Analysed: {{AnalysedAt}}');

  doc.saveAndClose();
  setSettingS456_('Investment Memo Template ID', doc.getId());
  const docFile = DriveApp.getFileById(doc.getId());
  notifyS456_('Template created and configured', docFile.getUrl());
  return docFile.getUrl();
}
