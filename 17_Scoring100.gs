function scoreDeal100_(deal) {
  const score = { financial: 0, strategic: 0, recurring: 0, growth: 0, structure: 0, risk: 5, total: 0 };

  if (deal.turnoverAmount >= 300000 && deal.turnoverAmount <= 2000000) score.financial += 12;
  else if (deal.turnoverAmount > 0) score.financial += 5;

  if (deal.ebitdaAmount >= 75000 && deal.ebitdaAmount <= 400000) score.financial += 12;
  else if (deal.ebitdaAmount > 0) score.financial += 5;

  if (deal.askingPriceAmount > 0 && deal.ebitdaAmount > 0) {
    const multiple = deal.askingPriceAmount / deal.ebitdaAmount;
    if (multiple <= 3) score.financial += 6;
    else if (multiple <= 4) score.financial += 4;
    else if (multiple <= 5) score.financial += 2;
  }

  if (/managed service provider|it support|network|cyber|cloud|telecom/i.test(deal.sector)) score.strategic = 20;
  else if (/software|saas|technology/i.test(deal.sector)) score.strategic = 12;
  else if (deal.sector) score.strategic = 5;

  if (deal.recurringRevenuePercent >= 70) score.recurring = 15;
  else if (deal.recurringRevenuePercent >= 50) score.recurring = 11;
  else if (deal.recurringRevenuePercent >= 25) score.recurring = 6;
  else if (/recurring|mrr|arr|contract/i.test(deal.recurringRevenue)) score.recurring = 5;

  if (/high/i.test(deal.aiUpside)) score.growth += 10;
  else if (/medium/i.test(deal.aiUpside)) score.growth += 6;
  else if (deal.aiUpside) score.growth += 2;

  if (/high/i.test(deal.cyberCloudUpside)) score.growth += 10;
  else if (/medium/i.test(deal.cyberCloudUpside)) score.growth += 6;
  else if (deal.cyberCloudUpside) score.growth += 2;

  if (/seller finance|vendor finance/i.test(deal.transactionStructure)) score.structure += 4;
  if (/earn.?out|deferred consideration|staged/i.test(deal.transactionStructure)) score.structure += 3;
  if (/retirement|succession/i.test(deal.sellerMotivation)) score.structure += 3;
  score.structure = Math.min(10, score.structure);

  if (/high/i.test(deal.ownerDependency)) score.risk -= 3;
  else if (/moderate|founder involved/i.test(deal.ownerDependency)) score.risk -= 1;

  if (/high|single customer|concentrated|major-client concentration/i.test(deal.customerConcentration)) score.risk -= 3;
  else if (/unknown/i.test(deal.customerConcentration)) score.risk -= 1;

  score.risk = Math.max(0, Math.min(5, score.risk));
  score.total = Math.max(0, Math.min(100, Math.round(
    score.financial + score.strategic + score.recurring +
    score.growth + score.structure + score.risk
  )));
  return score;
}

function recalculateAllDealScores100() {
  ensureScore100Headers_();

  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return;

  const headers = values[0];
  const header = headerMap_(headers);
  const scoreHeaders = [
    'Score / 10', 'Score / 100', 'Financial Score', 'Strategic Score',
    'Recurring Score', 'Growth Score', 'Structure Score', 'Risk Score'
  ];
  const outputs = {};
  scoreHeaders.forEach(name => outputs[name] = []);

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    if (!row.some(Boolean)) {
      scoreHeaders.forEach(name => outputs[name].push([
        header[name] === undefined ? '' : row[header[name]]
      ]));
      continue;
    }

    const deal = normalizeDeal_({
      company: valueByHeader_(row, header, 'Company / Opportunity'),
      sector: valueByHeader_(row, header, 'Sector'),
      turnover: valueByHeader_(row, header, 'Turnover'),
      ebitda: valueByHeader_(row, header, 'EBITDA / SDE'),
      askingPrice: valueByHeader_(row, header, 'Asking Price'),
      recurringRevenue: valueByHeader_(row, header, 'Recurring Revenue / MRR'),
      transactionStructure: valueByHeader_(row, header, 'Transaction Structure'),
      sellerMotivation: valueByHeader_(row, header, 'Seller Motivation'),
      aiUpside: valueByHeader_(row, header, 'AI Upside'),
      cyberCloudUpside: valueByHeader_(row, header, 'Cyber / Cloud Upside'),
      ownerDependency: valueByHeader_(row, header, 'Owner Dependency'),
      customerConcentration: valueByHeader_(row, header, 'Customer Concentration')
    });

    const score = scoreDeal100_(deal);
    outputs['Score / 10'].push([Math.round(score.total) / 10]);
    outputs['Score / 100'].push([score.total]);
    outputs['Financial Score'].push([score.financial]);
    outputs['Strategic Score'].push([score.strategic]);
    outputs['Recurring Score'].push([score.recurring]);
    outputs['Growth Score'].push([score.growth]);
    outputs['Structure Score'].push([score.structure]);
    outputs['Risk Score'].push([score.risk]);
  }

  scoreHeaders.forEach(name => {
    if (header[name] === undefined) return;
    sheet.getRange(2, header[name] + 1, outputs[name].length, 1).setValues(outputs[name]);
  });
}

function setScoreCell_(sheet, headers, rowNumber, name, value) {
  const index = headers.indexOf(name);
  if (index >= 0) sheet.getRange(rowNumber, index + 1).setValue(value);
}
