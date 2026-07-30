/** Canonical Deal object model. */
function createEmptyDeal_() {
  return {
    source: '', sourceMessageId: '', sourceThreadId: '', sourceDate: null,
    broker: '', brokerConfidence: 0, brokerContact: '', brokerEmail: '',
    company: '', opportunityTitle: '', reference: '', listingUrl: '',
    country: '', region: '', sector: '', subSector: '',
    turnover: '', turnoverAmount: 0, ebitda: '', ebitdaAmount: 0,
    askingPrice: '', askingPriceAmount: 0, recurringRevenue: '',
    recurringRevenuePercent: 0, transactionStructure: '', sellerMotivation: '',
    aiUpside: '', cyberCloudUpside: '', ownerDependency: '',
    customerConcentration: '', status: 'New opportunity',
    nextAction: 'Review opportunity', nextFollowUp: null,
    score10: 0, score100: 0, parserName: '', parserConfidence: 0,
    rawSubject: '', rawBody: '', notes: '', warnings: []
  };
}

function normalizeDeal_(deal) {
  const d = Object.assign(createEmptyDeal_(), deal || {});
  d.company = cleanText_(d.company);
  d.opportunityTitle = cleanText_(d.opportunityTitle);
  d.reference = cleanText_(d.reference);
  d.broker = cleanText_(d.broker);
  d.turnoverAmount = Number(d.turnoverAmount) || parseMoneyLike_(d.turnover);
  d.ebitdaAmount = Number(d.ebitdaAmount) || parseMoneyLike_(d.ebitda);
  d.askingPriceAmount = Number(d.askingPriceAmount) || parseMoneyLike_(d.askingPrice);
  d.recurringRevenuePercent = Number(d.recurringRevenuePercent) || parsePercentage_(d.recurringRevenue);
  if (!d.opportunityTitle) d.opportunityTitle = d.company || d.sector || (d.reference ? `Opportunity ${d.reference}` : '');
  if (!d.company) d.company = d.opportunityTitle;
  d.warnings = Array.isArray(d.warnings) ? d.warnings : [];
  return d;
}

function validateDeal_(deal) {
  const errors = [];
  const warnings = [];
  if (!deal.company && !deal.opportunityTitle) errors.push('Missing company or opportunity title');
  if (!deal.reference && !deal.listingUrl) warnings.push('No broker reference or listing URL detected');
  if (!deal.turnoverAmount) warnings.push('Turnover not detected');
  if (!deal.ebitdaAmount) warnings.push('EBITDA/SDE not detected');
  if (!deal.broker) warnings.push('Broker not detected');
  return { valid: errors.length === 0, errors, warnings };
}
