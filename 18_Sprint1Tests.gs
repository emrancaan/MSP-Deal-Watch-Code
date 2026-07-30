/** Manual smoke tests; no Gmail or spreadsheet writes. */
function testSprint1GenericParser() {
  const subject = 'Managed Service Provider - Ref 510721';
  const body = ['Location: North West England','Turnover: £1.2m','Adjusted EBITDA: £305k','Recurring Revenue: 72%','Asking Price: Offers Invited','The owner is seeking retirement.','Vendor finance may be considered.'].join('\n');
  const deal = parseGenericOpportunity_(subject, body, 'Broker Contact <broker@example.com>');
  const score = scoreDeal100_(deal);
  console.log(JSON.stringify({ deal, score }, null, 2));
  if (deal.reference !== '510721') throw new Error(`Reference failed: ${deal.reference}`);
  if (deal.turnoverAmount !== 1200000) throw new Error(`Turnover failed: ${deal.turnoverAmount}`);
  if (deal.ebitdaAmount !== 305000) throw new Error(`EBITDA failed: ${deal.ebitdaAmount}`);
  if (deal.recurringRevenuePercent !== 72) throw new Error(`Recurring revenue failed: ${deal.recurringRevenuePercent}`);
  return { passed: true, deal, score };
}
function testSprint1DuplicateComparison() {
  const deal = normalizeDeal_({ company: 'North West Managed IT Services Ltd', reference: '510721', broker: 'KBS', turnover: '£1.2m', ebitda: '£305k' });
  const candidate = { company: 'Northwest Managed IT Services', reference: 'KBS 510721', broker: 'KBS Corporate', turnover: 1200000, ebitda: 305000 };
  const result = compareDeals_(deal, candidate);
  console.log(JSON.stringify(result, null, 2));
  if (result.confidence < 0.9) throw new Error(`Expected duplicate confidence >= 0.9, received ${result.confidence}`);
  return { passed: true, result };
}
