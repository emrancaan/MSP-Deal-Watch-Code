/** Public verification commands intended for manual execution. */

function runMSPDealWatchSystemCheck() {
  checkSprint3DependenciesS456_();
  return runS456HealthCheck();
}

function runMSPDealWatchSmokeTests() {
  checkSprint3DependenciesS456_();
  return {
    sprint1Parser: testSprint1GenericParser(),
    sprint1Duplicates: testSprint1DuplicateComparison(),
    sprint3Classifier: testSprint3DocumentClassifier(),
    valuationAndCommittee: testS456ValuationAndCommittee(),
    health: runS456HealthCheck()
  };
}
