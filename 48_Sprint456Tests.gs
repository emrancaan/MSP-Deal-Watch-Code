/** Unified non-destructive smoke tests. */

function testS456InstallerSchema() {
  installS456Sheets_();
  installS456PipelineColumns_();
  return runS456HealthCheck();
}

function testS456Checklist() {
  const deal = { company: 'Test MSP Ltd', reference: 'TEST-456' };
  ensureChecklistForDeal_(deal);
  const missing = buildMissingDocumentsChecklist_(deal);
  if (!missing.length) throw new Error('Checklist test failed.');
  return missing;
}

function testS456ValuationAndCommittee() {
  const valuation = calculateIndicativeValuation_({
    ebitda: 250000,
    revenue: 1200000,
    recurringPercent: 78,
    growthPercent: 10,
    riskScore: 82
  });

  const committee = buildInvestmentCommitteeDecision_({
    acquisitionScore: 85,
    financialDD: 82,
    customerDD: 88,
    technicalDD: 84,
    cyberDD: 80,
    managementDD: 75,
    vendorDD: 85,
    legalDD: 70
  });

  if (!valuation.fairValue || committee.total < 60) {
    throw new Error('Valuation or committee test failed.');
  }
  return { valuation, committee };
}

function testS456DraftQueue() {
  const row = queueDraftActionS456_({
    company: 'Test MSP Ltd',
    reference: 'TEST-456',
    type: 'Test Draft',
    recipient: 'test@example.com',
    subject: 'Test only',
    body: 'This is a test draft and must not be sent.'
  });
  return { row, status: 'Ready for Review' };
}
