/** Verifies required Sprint 3 engine functions exist. */

function checkSprint3DependenciesS456_() {
  const required = [
    'analyseFinancialDueDiligence_',
    'analyseCustomerDueDiligence_',
    'analyseTechnicalDueDiligence_',
    'analyseCyberDueDiligence_',
    'analyseManagementReview_',
    'analyseVendorDependencies_',
    'analyseLegalDueDiligence_',
    'calculateIndicativeValuation_',
    'buildInvestmentCommitteeDecision_'
  ];

  const missing = required.filter(name => {
    try { return typeof this[name] !== 'function'; }
    catch (err) { return true; }
  });

  if (missing.length) {
    throw new Error(
      'Missing Sprint 3 dependencies: ' + missing.join(', ') +
      '. Install the Sprint 3 pack before running deal analysis.'
    );
  }
  return true;
}
