/** MSP Deal Watch CRM - Sprint 3 */

function buildInvestmentCommitteeDecision_(input) {
  const weighted = {
    acquisitionScore: (Number(input.acquisitionScore) || 0) * 0.35,
    financialDD: (Number(input.financialDD) || 0) * 0.2,
    customerDD: (Number(input.customerDD) || 0) * 0.1,
    technicalDD: (Number(input.technicalDD) || 0) * 0.1,
    cyberDD: (Number(input.cyberDD) || 0) * 0.1,
    managementDD: (Number(input.managementDD) || 0) * 0.05,
    legalDD: (Number(input.legalDD) || 0) * 0.05,
    vendorDD: (Number(input.vendorDD) || 0) * 0.05
  };
  const total = Math.round(Object.values(weighted).reduce((sum, value) => sum + value, 0));
  return {
    total,
    recommendation: total >= 80 ? 'BUY' : total >= 60 ? 'WATCH' : 'PASS',
    weighted
  };
}
