/** MSP Deal Watch CRM - Sprint 3 */

function analyseLegalDueDiligence_(input) {
  const checks = {
    nda: Boolean(input.nda),
    headsOfTerms: Boolean(input.headsOfTerms),
    spaDraft: Boolean(input.spaDraft),
    tupeReview: Boolean(input.tupeReview),
    ipOwnership: Boolean(input.ipOwnership),
    softwareLicences: Boolean(input.softwareLicences),
    gdprReview: Boolean(input.gdprReview),
    litigationReview: Boolean(input.litigationReview),
    employmentDisputesReview: Boolean(input.employmentDisputesReview)
  };
  const missingChecks = Object.keys(checks).filter(name => !checks[name]);
  const score = Math.max(0, 100 - missingChecks.length * 10);
  return { score, risk: riskBand_(score), missingChecks };
}
