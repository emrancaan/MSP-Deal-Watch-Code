/** Executive decision dashboard. */

function refreshDealDecisionDashboard() {
  const pipeline = getOrCreatePipelineSheetS456_();
  const dashboard = getOrCreateSheetS456_('Dashboard');
  ensureHeadersS456_(dashboard, ['Metric','Value','Updated At']);
  dashboard.clearContents();
  dashboard.appendRow(['Metric','Value','Updated At']);

  if (pipeline.getLastRow() < 2) return;

  const map = getHeaderMapS456_(pipeline);
  const rows = pipeline.getRange(2,1,pipeline.getLastRow()-1,pipeline.getLastColumn()).getValues();

  const recommendationIndex = map['Recommendation'] ? map['Recommendation'] - 1 : -1;
  const committeeIndex = map['Committee Score'] ? map['Committee Score'] - 1 : -1;
  const offerIndex = map['Suggested Offer'] ? map['Suggested Offer'] - 1 : -1;
  const completionIndex = map['DD Completion %'] ? map['DD Completion %'] - 1 : -1;
  const riskIndexes = [
    'Financial DD Score', 'Customer DD Score', 'Technical DD Score',
    'Cyber DD Score', 'Management DD Score', 'Vendor DD Score', 'Legal DD Score'
  ].map(header => map[header] ? map[header] - 1 : -1).filter(index => index >= 0);

  const recommendations = rows.map(r => recommendationIndex >= 0 ? String(r[recommendationIndex]) : '');
  const committeeScores = rows.map(r => committeeIndex >= 0 ? Number(r[committeeIndex]) : 0).filter(Boolean);
  const offers = rows.map(r => offerIndex >= 0 ? Number(r[offerIndex]) : 0);
  const completions = rows.map(r => completionIndex >= 0 ? Number(r[completionIndex]) : 0);
  const highRiskDeals = rows.filter(row => riskIndexes.some(index => {
    const rawValue = row[index];
    return rawValue !== '' && Number(rawValue) < 60;
  })).length;

  const metrics = [
    ['Total Deals', rows.length],
    ['BUY', recommendations.filter(x => x === 'BUY').length],
    ['WATCH', recommendations.filter(x => x === 'WATCH').length],
    ['PASS', recommendations.filter(x => x === 'PASS').length],
    ['Average Committee Score', averageS456_(committeeScores)],
    ['Total Suggested Offer Value', offers.reduce((a,b) => a+b, 0)],
    ['Average DD Completion', averageS456_(completions)],
    ['High-Risk Deals', highRiskDeals],
    ['Drafts Pending Review', countDraftsByStatusS456_(['Pending','Ready for Review'])]
  ];

  const now = new Date();
  dashboard.getRange(2,1,metrics.length,3)
    .setValues(metrics.map(([m,v]) => [m,v,now]));

  dashboard.getRange(2,2,metrics.length,1).setNumberFormat('#,##0.00');
}

function averageS456_(values) {
  if (!values.length) return 0;
  return Math.round(values.reduce((a,b) => a+b, 0) / values.length * 100) / 100;
}

function countDraftsByStatusS456_(statuses) {
  const sheet = getOrCreateSheetS456_(getS456SheetNames_().ACTION_QUEUE);
  if (sheet.getLastRow() < 2) return 0;
  const map = getHeaderMapS456_(sheet);
  return sheet.getRange(2,map['Status'],sheet.getLastRow()-1,1)
    .getValues().flat().filter(v => statuses.includes(String(v))).length;
}
