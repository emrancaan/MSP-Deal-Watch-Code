/** Writes analysis results to the pipeline and history sheet. */

function saveAnalysisS456_(sheet, rowNumber, analysis) {
  const headerMap = getHeaderMapS456_(sheet);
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
    'Missing Documents': analysis.missing.map(item => item.item).join('; '),
    'Last Analysed': analysis.analysedAt,
    'Analysis Version': analysis.version
  };
  const headers = Object.keys(values);
  requireHeadersS456_(headerMap, headers, 'Deal Pipeline analysis columns');

  const rowRange = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn());
  const row = rowRange.getValues()[0];
  headers.forEach(header => {
    row[headerMap[header] - 1] = values[header];
  });
  rowRange.setValues([row]);

  const currencyColumns = [
    'Fair Value', 'Suggested Offer', 'Maximum Price', 'Walk-Away Price'
  ].map(header => headerMap[header]);
  const currencyColumnsAreContiguous = currencyColumns.every(
    (column, index) => column === currencyColumns[0] + index
  );
  if (currencyColumnsAreContiguous) {
    sheet.getRange(rowNumber, currencyColumns[0], 1, currencyColumns.length)
      .setNumberFormat('£#,##0');
  } else {
    currencyColumns.forEach(column =>
      sheet.getRange(rowNumber, column).setNumberFormat('£#,##0')
    );
  }
  sheet.getRange(rowNumber, headerMap['DD Completion %']).setNumberFormat('0%');
}

function appendDealAnalysisS456_(analysis) {
  const sheet = getOrCreateSheetS456_('Deal Analysis');
  const headerMap = getHeaderMapS456_(sheet);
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

  requireHeadersS456_(headerMap, Object.keys(values), 'Deal Analysis');
  Object.keys(values).forEach(header => {
    row[headerMap[header] - 1] = values[header];
  });
  sheet.appendRow(row);
}
