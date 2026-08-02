/** MSP Deal Watch CRM - Sprint 3 */

function analyseCyberDueDiligence_(input) {
  const weights = {
    mfa: 10,
    edr: 10,
    xdr: 5,
    siem: 10,
    soc: 10,
    backup: 10,
    disasterRecovery: 10,
    incidentResponse: 10,
    cyberInsurance: 5,
    iso27001: 10,
    cyberEssentials: 5,
    gdpr: 5
  };
  let score = 0;
  const missingControls = [];

  Object.keys(weights).forEach(name => {
    if (input[name]) score += weights[name];
    else missingControls.push(name);
  });

  return { score, risk: riskBand_(score), missingControls };
}
