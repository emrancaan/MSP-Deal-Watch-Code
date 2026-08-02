/** MSP Deal Watch CRM - Sprint 3 */

function testSprint3ValuationEngine() {
  const result = calculateIndicativeValuation_({
    ebitda: 250000,
    revenue: 1200000,
    recurringPercent: 75,
    growthPercent: 10,
    riskScore: 80
  });
  console.log(JSON.stringify(result, null, 2));
  if (!result.fairValue) throw new Error('Valuation test failed');
  return result;
}

function testSprint3DueDiligenceEngines() {
  const financial = analyseFinancialDueDiligence_({
    revenue: 1200000,
    ebitda: 250000,
    askingPrice: 950000,
    grossMargin: 48,
    debtorDays: 45,
    revenueGrowth: 8,
    ebitdaGrowth: 10
  });
  const customer = analyseCustomerDueDiligence_({
    customerCount: 180,
    topCustomerPercent: 8,
    topFivePercent: 28,
    churnPercent: 5,
    recurringPercent: 78
  });
  const technical = analyseTechnicalDueDiligence_({
    technologies: ['Microsoft 365', 'Azure', 'Cisco', 'HaloPSA'],
    certifications: ['ISO 27001', 'Microsoft Partner'],
    documentationQuality: 'Good',
    legacyDependency: 'Low',
    automationLevel: 'High'
  });
  const cyber = analyseCyberDueDiligence_({
    mfa: true,
    edr: true,
    xdr: true,
    siem: true,
    soc: true,
    backup: true,
    disasterRecovery: true,
    incidentResponse: true,
    cyberInsurance: true,
    iso27001: true,
    cyberEssentials: true,
    gdpr: true
  });
  const committee = buildInvestmentCommitteeDecision_({
    acquisitionScore: 82,
    financialDD: financial.score,
    customerDD: customer.score,
    technicalDD: technical.score,
    cyberDD: cyber.score,
    managementDD: 80,
    legalDD: 75,
    vendorDD: 85
  });
  console.log(JSON.stringify({ financial, customer, technical, cyber, committee }, null, 2));
  if (committee.total < 60) throw new Error('Committee score too low');
  return { financial, customer, technical, cyber, committee };
}

function testSprint3DocumentClassifier() {
  [
    ['Target IM.pdf', 'Information Memorandum'],
    ['2025 Accounts.xlsx', 'Financial Statements'],
    ['Customer List.csv', 'Customer Schedule'],
    ['ISO27001 Certificate.pdf', 'Cyber Security Evidence']
  ].forEach(([filename, expectedType]) => {
    const result = classifyDueDiligenceDocument_(filename, 'application/pdf');
    if (result.documentType !== expectedType) {
      throw new Error(`${filename}: ${result.documentType}`);
    }
  });
  return { passed: true };
}
