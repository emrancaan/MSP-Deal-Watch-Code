/**
 * MSP Deal Watch CRM V2 — 04_Scoring.gs
 * Modularised from the tested Version 2 source.
 */

function recalculateAllDealScores() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return;

  const header = headerMap_(values[0]);
  const scoreCol = header['Score / 10'];
  if (scoreCol === undefined) return;

  const scores = [];

  for (let i = 1; i < values.length; i++) {
    scores.push([calculateDealScore_(values[i], header)]);
  }

  if (scores.length) {
    sheet.getRange(2, scoreCol + 1, scores.length, 1).setValues(scores);
  }
}

function calculateDealScore_(row, header) {
  let score = 0;

  const sector = normalize_(valueByHeader_(row, header, 'Sector'));
  const recurring = normalize_(valueByHeader_(row, header, 'Recurring Revenue / MRR'));
  const structure = normalize_(valueByHeader_(row, header, 'Transaction Structure'));
  const motivation = normalize_(valueByHeader_(row, header, 'Seller Motivation'));
  const ai = normalize_(valueByHeader_(row, header, 'AI Upside'));
  const cyber = normalize_(valueByHeader_(row, header, 'Cyber / Cloud Upside'));
  const owner = normalize_(valueByHeader_(row, header, 'Owner Dependency'));
  const concentration = normalize_(valueByHeader_(row, header, 'Customer Concentration'));
  const turnover = parseMoneyLike_(valueByHeader_(row, header, 'Turnover'));
  const ebitda = parseMoneyLike_(valueByHeader_(row, header, 'EBITDA / SDE'));
  const asking = parseMoneyLike_(valueByHeader_(row, header, 'Asking Price'));

  if (/(msp|managed service|it support|network|cyber|cloud|telecom)/.test(sector)) score += 2.0;
  if (/(recurring|mrr|arr|contract)/.test(recurring)) score += 1.0;

  const recurringPct = parsePercentage_(recurring);
  if (recurringPct >= 60) score += 1.0;
  else if (recurringPct >= 30) score += 0.5;

  if (/(seller finance|vendor finance|earn.?out|staged|minority)/.test(structure)) score += 1.0;
  if (/(retirement|succession|lifestyle|health)/.test(motivation)) score += 0.5;
  if (/(high)/.test(ai)) score += 0.75;
  else if (/(medium)/.test(ai)) score += 0.4;
  if (/(high)/.test(cyber)) score += 0.75;
  else if (/(medium)/.test(cyber)) score += 0.4;

  if (/(low|moderate)/.test(owner)) score += 0.5;
  if (/(no client above|low|diversified)/.test(concentration)) score += 0.5;

  if (turnover >= 300000 && turnover <= 2000000) score += 0.75;
  if (ebitda >= 75000 && ebitda <= 400000) score += 0.75;

  if (asking > 0 && ebitda > 0) {
    const multiple = asking / ebitda;
    if (multiple <= 3) score += 1.0;
    else if (multiple <= 4) score += 0.6;
    else if (multiple >= 6) score -= 0.5;
  }

  return Math.max(0, Math.min(10, Math.round(score * 10) / 10));
}

function parsePercentage_(value) {
  const match = String(value || '').match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? Number(match[1]) : 0;
}

function parseMoneyLike_(value) {
  const text = String(value || '').toLowerCase().replace(/,/g, '');
  const match = text.match(/(-?\d+(?:\.\d+)?)\s*(k|m|million|thousand)?/);
  if (!match) return 0;

  let amount = Number(match[1]);
  const unit = match[2] || '';

  if (unit === 'k' || unit === 'thousand') amount *= 1000;
  if (unit === 'm' || unit === 'million') amount *= 1000000;
  return amount;
}
