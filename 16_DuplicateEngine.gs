/** Multi-signal duplicate detection. */
function findPotentialDealDuplicate_(deal) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE), values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return null;
  const header = headerMap_(values[0]); let best = null;
  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const candidate = {
      company: valueByHeader_(row, header, 'Company / Opportunity'),
      broker: valueByHeader_(row, header, 'Broker / Contact'),
      reference: valueByHeader_(row, header, 'Listing Ref / URL'),
      turnover: parseMoneyLike_(valueByHeader_(row, header, 'Turnover')),
      ebitda: parseMoneyLike_(valueByHeader_(row, header, 'EBITDA / SDE'))
    };
    const result = compareDeals_(deal, candidate);
    if (!best || result.confidence > best.confidence) best = { row: i + 1, confidence: result.confidence, reasons: result.reasons };
  }
  return best && best.confidence >= 0.6 ? best : null;
}
function compareDeals_(deal, candidate) {
  let points = 0, possible = 0; const reasons = [];
  if (deal.reference && candidate.reference) { possible += 5; if (normalize_(candidate.reference).includes(normalize_(deal.reference)) || normalize_(deal.reference).includes(normalize_(candidate.reference))) { points += 5; reasons.push('Reference match'); } }
  if (deal.company && candidate.company) { possible += 4; const s = tokenSimilarity_(deal.company, candidate.company); points += 4 * s; if (s >= 0.75) reasons.push('Company/title similarity'); }
  if (deal.broker && candidate.broker) { possible += 1; if (normalize_(candidate.broker).includes(normalize_(deal.broker))) { points += 1; reasons.push('Broker match'); } }
  if (deal.turnoverAmount && candidate.turnover) { possible += 1; if (Math.abs(deal.turnoverAmount - candidate.turnover) / Math.max(deal.turnoverAmount, candidate.turnover) <= 0.05) { points += 1; reasons.push('Turnover match'); } }
  if (deal.ebitdaAmount && candidate.ebitda) { possible += 1; if (Math.abs(deal.ebitdaAmount - candidate.ebitda) / Math.max(deal.ebitdaAmount, candidate.ebitda) <= 0.08) { points += 1; reasons.push('EBITDA match'); } }
  return { confidence: possible ? points / possible : 0, reasons };
}
function tokenSimilarity_(left, right) {
  const normalizedLeft = normalizeCompany_(left);
  const normalizedRight = normalizeCompany_(right);
  const compactLeft = normalizedLeft.replace(/\s+/g, '');
  const compactRight = normalizedRight.replace(/\s+/g, '');
  if (compactLeft && compactLeft === compactRight) return 1;

  const a = new Set(normalizedLeft.split(' ').filter(t => t.length >= 3));
  const b = new Set(normalizedRight.split(' ').filter(t => t.length >= 3));
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter(t => b.has(t)).length;
  return intersection / new Set([...a, ...b]).size;
}
