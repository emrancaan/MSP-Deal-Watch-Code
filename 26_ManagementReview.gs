/** MSP Deal Watch CRM - Sprint 3 */

function analyseManagementReview_(input) {
  let score = 100;
  const findings = [];
  const ownerDependency = normalize_(input.ownerDependency || '');
  const managementDepth = normalize_(input.managementDepth || '');
  const staffTurnover = Number(input.staffTurnover) || 0;
  const engineers = Number(input.engineers) || 0;
  const totalEmployees = Number(input.totalEmployees) || 0;

  if (/high/.test(ownerDependency)) {
    score -= 30;
    findings.push('High owner dependency');
  } else if (/moderate/.test(ownerDependency)) {
    score -= 15;
    findings.push('Moderate owner dependency');
  }
  if (/weak|limited|none/.test(managementDepth)) {
    score -= 25;
    findings.push('Weak management depth');
  }
  if (staffTurnover >= 20) {
    score -= 20;
    findings.push('High staff turnover');
  }
  if (totalEmployees && engineers / totalEmployees < 0.35) {
    score -= 10;
    findings.push('Low engineering ratio');
  }

  return { score: Math.max(0, score), risk: riskBand_(score), findings };
}
