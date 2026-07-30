/**
 * MSP Deal Watch CRM
 * Public Apps Script commands.
 *
 * Only functions in this file are intended to be selected manually
 * from the Apps Script Run menu.
 */

/**
 * Run all safe configuration checks.
 */
function runMSPDealWatchSystemCheck() {
  const result = {
    dependencies: checkSprint3DependenciesS456(),
    health: runS456HealthCheck()
  };

  console.log(JSON.stringify(result, null, 2));
  return result;
}

/**
 * Run the safe, non-email smoke tests.
 *
 * This creates TEST-456 checklist and Draft Queue records.
 * It does not send any email.
 */
function runMSPDealWatchSmokeTests() {
  const results = {
    dependencies: checkSprint3DependenciesS456(),
    valuation: testS456ValuationAndCommittee(),
    checklist: testS456Checklist(),
    draftQueue: testS456DraftQueue()
  };

  console.log(JSON.stringify(results, null, 2));
  return results;
}

/**
 * Run the Sprint 3 analysis-engine tests.
 */
function runSprint3EngineTests() {
  const results = {
    valuation: testSprint3ValuationEngine(),
    dueDiligence: testSprint3DueDiligenceEngines(),
    documentClassifier: testSprint3DocumentClassifier()
  };

  console.log(JSON.stringify(results, null, 2));
  return results;
}

/**
 * Install or upgrade the unified Sprint 4–6 components.
 */
function runMSPDealWatchInstallation() {
  installSprints456();

  return {
    installed: true,
    version: getSettingS456_('S456 Version', 'Unknown')
  };
}

/**
 * Create or replace the standard investment-memo template.
 */
function runInvestmentMemoTemplateSetup() {
  return createStandardInvestmentMemoTemplate();
}

/**
 * Analyse the currently selected Deal Pipeline row.
 */
function runSelectedDealAnalysis() {
  return analyseSelectedDeal();
}

/**
 * Generate an investment memo for the selected pipeline row.
 */
function runSelectedDealMemoExport() {
  return createMemoForSelectedDeal();
}

/**
 * Refresh the decision dashboard.
 */
function runDecisionDashboardRefresh() {
  return refreshDealDecisionDashboard();
}

/**
 * Create a spreadsheet backup.
 */
function runMSPDealWatchBackup() {
  return createS456Backup();
}

/**
 * Process only Draft Queue entries marked Approved.
 *
 * This creates Gmail drafts only. It does not send messages.
 */
function runApprovedDraftCreation() {
  return processApprovedDraftQueue();
}