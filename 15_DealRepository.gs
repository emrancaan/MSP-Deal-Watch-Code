function appendDealToPipeline_(deal) {
  ensureScore100Headers_();
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  const row = new Array(headers.length).fill('');
  const score = scoreDeal100_(deal);

  const values = {
    'Date Found': deal.sourceDate || new Date(),
    'Company / Opportunity': deal.company,
    'Broker / Contact': [deal.broker, deal.brokerContact].filter(Boolean).join(' — '),
    'Country': deal.country,
    'Sector': deal.sector,
    'Turnover': deal.turnover,
    'EBITDA / SDE': deal.ebitda,
    'Asking Price': deal.askingPrice,
    'Recurring Revenue / MRR': deal.recurringRevenue,
    'Transaction Structure': deal.transactionStructure,
    'Seller Motivation': deal.sellerMotivation,
    'AI Upside': deal.aiUpside,
    'Cyber / Cloud Upside': deal.cyberCloudUpside,
    'Listing Ref / URL': deal.listingUrl || deal.reference,
    'DealWatch Label': 'DealWatch',
    'Current Status': deal.status,
    'Next Action': deal.nextAction,
    'Next Follow-up': deal.nextFollowUp,
    'Owner Dependency': deal.ownerDependency,
    'Customer Concentration': deal.customerConcentration,
    'Score / 10': Math.round(score.total) / 10,
    'Score / 100': score.total,
    'Financial Score': score.financial,
    'Strategic Score': score.strategic,
    'Recurring Score': score.recurring,
    'Growth Score': score.growth,
    'Structure Score': score.structure,
    'Risk Score': score.risk,
    'Parser': deal.parserName || '',
    'Broker Confidence': Number(deal.brokerConfidence || 0),
    'Notes': buildDealNotes_(deal, score)
  };

  Object.keys(values).forEach(name => setPipelineValue_(row, headers, name, values[name]));
  sheet.appendRow(row);
  return sheet.getLastRow();
}

function mergeDealIntoPipelineRow_(rowNumber, deal) {
  ensureScore100Headers_();
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  const score = scoreDeal100_(deal);

  const values = {
    'Company / Opportunity': deal.company,
    'Broker / Contact': [deal.broker, deal.brokerContact].filter(Boolean).join(' — '),
    'Country': deal.country,
    'Sector': deal.sector,
    'Turnover': deal.turnover,
    'EBITDA / SDE': deal.ebitda,
    'Asking Price': deal.askingPrice,
    'Recurring Revenue / MRR': deal.recurringRevenue,
    'Transaction Structure': deal.transactionStructure,
    'Seller Motivation': deal.sellerMotivation,
    'AI Upside': deal.aiUpside,
    'Cyber / Cloud Upside': deal.cyberCloudUpside,
    'Listing Ref / URL': deal.listingUrl || deal.reference,
    'Score / 10': Math.round(score.total) / 10,
    'Score / 100': score.total,
    'Financial Score': score.financial,
    'Strategic Score': score.strategic,
    'Recurring Score': score.recurring,
    'Growth Score': score.growth,
    'Structure Score': score.structure,
    'Risk Score': score.risk,
    'Parser': deal.parserName || '',
    'Broker Confidence': Number(deal.brokerConfidence || 0)
  };

  Object.keys(values).forEach(name => {
    const index = headers.indexOf(name);
    if (index >= 0 && values[name] !== '' && values[name] !== null && values[name] !== undefined) {
      sheet.getRange(rowNumber, index + 1).setValue(values[name]);
    }
  });
}

function setPipelineValue_(row, headers, headerName, value) {
  const index = headers.indexOf(headerName);
  if (index >= 0 && value !== undefined && value !== null) row[index] = value;
}

function buildDealNotes_(deal, score) {
  const notes = [
    `Parser: ${deal.parserName || 'Unknown'}`,
    `Score / 100: ${score.total}`,
    `Breakdown: financial ${score.financial}/30, strategic ${score.strategic}/20, recurring ${score.recurring}/15, growth ${score.growth}/20, structure ${score.structure}/10, risk ${score.risk}/5`
  ];
  if (deal.warnings && deal.warnings.length) notes.push(`Warnings: ${deal.warnings.join('; ')}`);
  return notes.join('\n');
}
