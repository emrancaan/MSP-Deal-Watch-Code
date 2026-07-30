/** Writes analysis results to the pipeline and history sheet. */

function saveAnalysisS456_(sheet, rowNumber, analysis) {
  const map = getHeaderMapS456_(sheet);
  const values = {
    'Financial DD Score': analysis.financial.score,
    'Customer DD Score': analysis.customer.score,
    'Technical DD Score': analysis.technical.score,
    'Cyber DD Score': analysis.cyber.score,
    'Management DD Score': analysis.management.score,
    'Vendor DD Score': analysis.vendor.score,
    'Legal DD Score': analysis.legal.score,
    'Committee Score': analysis.committee.total,
    'Recommendation': analysis.committee.recommendation,
    'Fair Value': analysis.valuation.fairValue,
    'Suggested Offer': analysis.valuation.suggestedOffer,
    'Maximum Price': analysis.valuation.maximumPrice,
    'Walk-Away Price': analysis.valuation.walkAwayPrice,
    'DD Completion %': analysis.ddCompletion / 100,
    'Missing Documents': analysis.missing.map(x => x.item).join('; '),
    'Last Analysed': analysis.analysedAt,
    'Analysis Version': analysis.version
  };

  Object.keys(values).forEach(header => {
    if (map[header]) sheet.getRange(rowNumber, map[header]).setValue(values[header]);
  });

  ['Fair Value','Suggested Offer','Maximum Price','Walk-Away Price'].forEach(header => {
    if (map[header]) sheet.getRange(rowNumber, map[header]).setNumberFormat('£#,##0');
  });
  if (map['DD Completion %']) {
    sheet.getRange(rowNumber, map['DD Completion %']).setNumberFormat('0%');
  }
}

function appendDealAnalysisS456_(analysis) {
  const sheet = getOrCreateSheetS456_('Deal Analysis');
  const h = getHeaderMapS456_(sheet);
  const row = new Array(sheet.getLastColumn()).fill('');
  const values = {
    'Date Analysed': analysis.analysedAt,
    'Company': analysis.deal.company,
    'Reference': analysis.deal.reference,
    'Acquisition Score': analysis.acquisitionScore,
    'Financial DD': analysis.financial.score,
    'Customer DD': analysis.customer.score,
    'Technical DD': analysis.technical.score,
    'Cyber DD': analysis.cyber.score,
    'Management DD': analysis.management.score,
    'Vendor DD': analysis.vendor.score,
    'Legal DD': analysis.legal.score,
    'Committee Score': analysis.committee.total,
    'Recommendation': analysis.committee.recommendation,
    'Fair Value': analysis.valuation.fairValue,
    'Suggested Offer': analysis.valuation.suggestedOffer,
    'Maximum Price': analysis.valuation.maximumPrice,
    'Walk-Away Price': analysis.valuation.walkAwayPrice,
    'DD Completion %': analysis.ddCompletion / 100,
    'Key Risks': analysis.keyRisks.join('; '),
    'Analysis Version': analysis.version
  };
  Object.keys(values).forEach(k => { if (h[k]) row[h[k]-1] = values[k]; });
  sheet.appendRow(row);
}
