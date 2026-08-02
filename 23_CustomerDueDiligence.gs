/** MSP Deal Watch CRM - Sprint 3 */

function analyseCustomerDueDiligence_(input) {
  let score = 100;
  const findings = [];
  const customerCount = Number(input.customerCount) || 0;
  const topCustomerPercent = Number(input.topCustomerPercent) || 0;
  const topFivePercent = Number(input.topFivePercent) || 0;
  const churnPercent = Number(input.churnPercent) || 0;
  const recurringPercent = Number(input.recurringPercent) || 0;

  if (!customerCount) {
    findings.push('Customer count missing');
    score -= 15;
  } else if (customerCount < 20) {
    findings.push('Small customer base');
    score -= 15;
  }
  if (topCustomerPercent >= 20) {
    findings.push('High single-customer concentration');
    score -= 25;
  } else if (topCustomerPercent >= 10) {
    findings.push('Moderate single-customer concentration');
    score -= 10;
  }
  if (topFivePercent >= 50) {
    findings.push('High top-five concentration');
    score -= 15;
  }
  if (churnPercent >= 15) {
    findings.push('High churn');
    score -= 20;
  } else if (churnPercent >= 8) {
    findings.push('Moderate churn');
    score -= 10;
  }
  if (recurringPercent < 50) {
    findings.push('Recurring revenue below preferred level');
    score -= 15;
  }

  return { score: Math.max(0, score), risk: riskBand_(score), findings };
}
