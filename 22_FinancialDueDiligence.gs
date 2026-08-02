/** MSP Deal Watch CRM - Sprint 3 */

function analyseFinancialDueDiligence_(input) {
  const revenue = Number(input.revenue) || 0;
  const ebitda = Number(input.ebitda) || 0;
  const askingPrice = Number(input.askingPrice) || 0;
  const grossMargin = Number(input.grossMargin) || 0;
  const debtorDays = Number(input.debtorDays) || 0;
  const revenueGrowth = Number(input.revenueGrowth) || 0;
  const ebitdaGrowth = Number(input.ebitdaGrowth) || 0;
  let score = 100;
  const findings = [];
  const ebitdaMargin = revenue ? ebitda / revenue * 100 : 0;
  const ebitdaMultiple = askingPrice && ebitda ? askingPrice / ebitda : 0;

  if (!revenue) {
    findings.push('Revenue data missing');
    score -= 20;
  }
  if (!ebitda) {
    findings.push('EBITDA data missing');
    score -= 25;
  }
  if (ebitdaMargin && ebitdaMargin < 10) {
    findings.push('Low EBITDA margin');
    score -= 15;
  }
  if (grossMargin && grossMargin < 35) {
    findings.push('Low gross margin');
    score -= 10;
  }
  if (debtorDays > 60) {
    findings.push('High debtor days');
    score -= 10;
  }
  if (revenueGrowth < 0) {
    findings.push('Revenue declining');
    score -= 10;
  }
  if (ebitdaGrowth < 0) {
    findings.push('EBITDA declining');
    score -= 10;
  }
  if (ebitdaMultiple > 5) {
    findings.push('High EBITDA multiple');
    score -= 10;
  }

  return {
    score: Math.max(0, score),
    risk: riskBand_(score),
    ebitdaMargin: round2_(ebitdaMargin),
    ebitdaMultiple: round2_(ebitdaMultiple),
    findings
  };
}
