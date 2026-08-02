/** End-to-end deal analysis orchestrator. */

function analyseSelectedDeal() {
  const sheet = getOrCreatePipelineSheetS456_();
  const row = sheet.getActiveRange().getRow();
  if (row < 2) throw new Error('Select a deal row first.');
  return analysePipelineRowS456_(sheet, row);
}

function analyseAllDeals() {
  const sheet = getOrCreatePipelineSheetS456_();
  const properties = PropertiesService.getDocumentProperties();
  const savedRow = Number(properties.getProperty('DW_S456_ANALYSIS_NEXT_ROW') || 2);
  const startRow = Math.max(2, Math.min(savedRow, Math.max(sheet.getLastRow(), 2)));
  const deadline = Date.now() + 270000;
  const results = [];
  for (let row = startRow; row <= sheet.getLastRow(); row++) {
    try {
      results.push(analysePipelineRowS456_(sheet, row));
    } catch (err) {
      logS456_('analyseAllDeals', 'ERROR', '', err.message, err.stack);
    }

    if (Date.now() >= deadline && row < sheet.getLastRow()) {
      properties.setProperty('DW_S456_ANALYSIS_NEXT_ROW', String(row + 1));
      scheduleAnalysisContinuationS456_();
      return results;
    }
  }
  properties.deleteProperty('DW_S456_ANALYSIS_NEXT_ROW');
  return results;
}

function continueScheduledDealAnalysisS456() {
  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (trigger.getHandlerFunction() === 'continueScheduledDealAnalysisS456') {
      ScriptApp.deleteTrigger(trigger);
    }
  });
  return runScheduledDealAnalysis();
}

function scheduleAnalysisContinuationS456_() {
  const handler = 'continueScheduledDealAnalysisS456';
  const exists = ScriptApp.getProjectTriggers()
    .some(trigger => trigger.getHandlerFunction() === handler);
  if (!exists) {
    ScriptApp.newTrigger(handler).timeBased().after(60000).create();
  }
}

function runScheduledDealAnalysis() {
  if (String(getSettingS456_('Enable Scheduled Analysis', 'TRUE')).toUpperCase() !== 'TRUE') {
    return;
  }
  return analyseAllDeals();
}

function analysePipelineRowS456_(sheet, rowNumber) {
  checkSprint3DependenciesS456_();

  const headers = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0].map(String);
  const row = sheet.getRange(rowNumber,1,1,sheet.getLastColumn()).getValues()[0];
  const deal = rowToObjectS456_(headers, row);
  const identity = getPipelineIdentityS456_(deal);

  if (!identity.reference && !identity.company) {
    throw new Error(`Row ${rowNumber} has no company or reference.`);
  }

  const checklistSummary = ensureChecklistForDeal_(identity);

  const required = requirePipelineFieldsS456_(deal, [
    'score100', 'revenue', 'ebitda', 'recurringPercent'
  ]);
  const acquisitionScore = parseNumberS456_(required.score100);
  const revenue = parseNumberS456_(required.revenue);
  const ebitda = parseNumberS456_(required.ebitda);
  const askingPrice = parseNumberS456_(getPipelineFieldS456_(deal, 'askingPrice'));
  const recurringPercent = normalizePercentS456_(required.recurringPercent);
  const growthPercent = normalizePercentS456_(getPipelineFieldS456_(deal, 'growthPercent'));

  if (recurringPercent < 0 || recurringPercent > 100) {
    throw new Error(
      `Analysis stopped because recurring revenue is not a valid percentage: ${required.recurringPercent}`
    );
  }

  const financial = analyseFinancialDueDiligence_({
    revenue, ebitda, askingPrice,
    grossMargin: normalizePercentS456_(deal['Gross Margin %']),
    debtorDays: parseNumberS456_(deal['Debtor Days']),
    revenueGrowth: growthPercent,
    ebitdaGrowth: normalizePercentS456_(deal['EBITDA Growth %'])
  });

  const customer = analyseCustomerDueDiligence_({
    customerCount: parseNumberS456_(deal['Customer Count']),
    topCustomerPercent: normalizePercentS456_(deal['Top Customer %']),
    topFivePercent: normalizePercentS456_(deal['Top Five Customers %']),
    churnPercent: normalizePercentS456_(deal['Churn %']),
    recurringPercent
  });

  const technical = analyseTechnicalDueDiligence_({
    technologies: String(deal['Technology Stack'] || '').split(',').map(s => s.trim()).filter(Boolean),
    certifications: String(deal['Certifications'] || '').split(',').map(s => s.trim()).filter(Boolean),
    documentationQuality: deal['Documentation Quality'],
    legacyDependency: deal['Legacy Dependency'],
    automationLevel: deal['Automation Level']
  });

  const cyber = analyseCyberDueDiligence_({
    mfa: truthyS456_(deal['MFA']),
    edr: truthyS456_(deal['EDR']),
    xdr: truthyS456_(deal['XDR']),
    siem: truthyS456_(deal['SIEM']),
    soc: truthyS456_(deal['SOC']),
    backup: truthyS456_(deal['Backup']),
    disasterRecovery: truthyS456_(deal['Disaster Recovery']),
    incidentResponse: truthyS456_(deal['Incident Response']),
    cyberInsurance: truthyS456_(deal['Cyber Insurance']),
    iso27001: truthyS456_(deal['ISO 27001']),
    cyberEssentials: truthyS456_(deal['Cyber Essentials']),
    gdpr: truthyS456_(deal['GDPR Review'])
  });

  const management = analyseManagementReview_({
    ownerDependency: deal['Owner Dependency'],
    managementDepth: deal['Management Depth'],
    staffTurnover: normalizePercentS456_(deal['Staff Turnover %']),
    engineers: parseNumberS456_(deal['Engineers']),
    totalEmployees: parseNumberS456_(deal['Employees'])
  });

  const vendor = analyseVendorDependencies_({
    vendors: String(deal['Vendors'] || '').split(',').map(s => s.trim()).filter(Boolean),
    topVendorPercent: normalizePercentS456_(deal['Top Vendor %'])
  });

  const legal = analyseLegalDueDiligence_({
    nda: truthyS456_(deal['NDA']),
    headsOfTerms: truthyS456_(deal['Heads of Terms']),
    spaDraft: truthyS456_(deal['SPA Draft']),
    tupeReview: truthyS456_(deal['TUPE Review']),
    ipOwnership: truthyS456_(deal['IP Ownership']),
    softwareLicences: truthyS456_(deal['Software Licences']),
    gdprReview: truthyS456_(deal['GDPR Review']),
    litigationReview: truthyS456_(deal['Litigation Review']),
    employmentDisputesReview: truthyS456_(deal['Employment Disputes Review'])
  });

  const riskComposite = Math.round(
    (financial.score + customer.score + technical.score + cyber.score +
     management.score + vendor.score + legal.score) / 7
  );

  const valuation = calculateIndicativeValuation_({
    ebitda, revenue, recurringPercent, growthPercent, riskScore: riskComposite
  });

  const committee = buildInvestmentCommitteeDecision_({
    acquisitionScore,
    financialDD: financial.score,
    customerDD: customer.score,
    technicalDD: technical.score,
    cyberDD: cyber.score,
    managementDD: management.score,
    vendorDD: vendor.score,
    legalDD: legal.score
  });

  const missing = checklistSummary.missing;
  const ddCompletion = checklistSummary.completion;
  const keyRisks = collectKeyRisksS456_([
    financial, customer, technical, management, vendor
  ], cyber, legal);

  const analysis = {
    deal: identity,
    acquisitionScore,
    financial, customer, technical, cyber, management, vendor, legal,
    valuation, committee, missing, ddCompletion, keyRisks,
    analysedAt: new Date(),
    version: '6.0.0'
  };

  saveAnalysisS456_(sheet, rowNumber, analysis);
  appendDealAnalysisS456_(analysis);
  maybeAdvancePipelineStageS456_(sheet, rowNumber, deal, analysis);
  logS456_('analysePipelineRowS456_', 'INFO', identity.reference, 'Deal analysed', analysis);

  return analysis;
}

function truthyS456_(value) {
  return ['TRUE','YES','Y','1','RECEIVED','APPROVED'].includes(
    String(value || '').trim().toUpperCase()
  );
}

function collectKeyRisksS456_(engines, cyber, legal) {
  const findings = [];
  engines.forEach(engine => (engine.findings || []).forEach(f => findings.push(f)));
  (cyber.missingControls || []).slice(0,5).forEach(f => findings.push('Missing cyber control: ' + f));
  (legal.missingChecks || []).slice(0,5).forEach(f => findings.push('Outstanding legal review: ' + f));
  return [...new Set(findings)].slice(0,12);
}
