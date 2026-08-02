const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const projectRoot = path.resolve(__dirname, '..');
const context = vm.createContext({ console });
[
  '02_Gmail.gs',
  '04_Scoring.gs',
  '05_Drive.gs',
  '08_Utilities.gs',
  '10_DealModel.gs',
  '16_DuplicateEngine.gs',
  '20_DocumentIntelligence.gs',
  '22_FinancialDueDiligence.gs',
  '23_CustomerDueDiligence.gs',
  '24_TechnicalDueDiligence.gs',
  '25_CyberDueDiligence.gs',
  '26_ManagementReview.gs',
  '27_VendorAnalysis.gs',
  '28_LegalDueDiligence.gs',
  '29_ValuationEngine.gs',
  '30_InvestmentCommittee.gs',
  '35_Sprint3Utilities.gs',
  '37_SchemaAndConfig.gs'
].forEach(file => {
  vm.runInContext(
    fs.readFileSync(path.join(projectRoot, file), 'utf8'),
    context,
    { filename: file }
  );
});

const v2Row = {
  'Company / Opportunity': 'Example MSP Ltd',
  'Listing Ref / URL': 'REF-100',
  'Broker / Contact': 'Example Broker',
  'Turnover': '£1.2m',
  'EBITDA / SDE': '£250k',
  'Recurring Revenue / MRR': '75%',
  'Score / 100': 82
};

assert.strictEqual(context.getPipelineFieldS456_(v2Row, 'ebitda'), '£250k');
assert.strictEqual(context.getPipelineFieldS456_(v2Row, 'reference'), 'REF-100');
assert.strictEqual(context.parseNumberS456_('£250k'), 250000);
assert.strictEqual(context.normalizePercentS456_('75%'), 75);
assert.deepStrictEqual(
  JSON.parse(JSON.stringify(context.requirePipelineFieldsS456_(v2Row, [
    'score100', 'revenue', 'ebitda', 'recurringPercent'
  ]))),
  {
    score100: 82,
    revenue: '£1.2m',
    ebitda: '£250k',
    recurringPercent: '75%'
  }
);
assert.throws(
  () => context.requirePipelineFieldsS456_({}, ['ebitda']),
  /No valuation has been written/
);

const valuation = context.calculateIndicativeValuation_({
  ebitda: 250000,
  revenue: 1200000,
  recurringPercent: 75,
  growthPercent: 10,
  riskScore: 80
});
assert.strictEqual(valuation.fairValue, 1100000);
assert.notStrictEqual(valuation.fairValue, 600000);

assert.strictEqual(
  context.classifyDueDiligenceDocument_('2025 Accounts.pdf', 'application/pdf').documentType,
  'Financial Statements'
);
const firstName = context.buildStoredAttachmentName_('Accounts.pdf', 'message-a', 0);
const secondName = context.buildStoredAttachmentName_('Accounts.pdf', 'message-b', 0);
assert.notStrictEqual(firstName, secondName);
assert.strictEqual(
  firstName,
  context.buildStoredAttachmentName_('Accounts.pdf', 'message-a', 0)
);

assert.deepStrictEqual(
  JSON.parse(JSON.stringify(context.getNextGmailSyncCheckpoint_(1000, 5000, 0, 100, 100))),
  {
    backlogPending: true,
    lastSyncMs: 1000,
    scanCutoffMs: 5000,
    scanOffset: 100
  }
);
assert.deepStrictEqual(
  JSON.parse(JSON.stringify(context.getNextGmailSyncCheckpoint_(1000, 5000, 100, 25, 100))),
  {
    backlogPending: false,
    lastSyncMs: 5000,
    scanCutoffMs: null,
    scanOffset: 0
  }
);

const duplicateDeal = context.normalizeDeal_({
  company: 'North West Managed IT Services Ltd',
  reference: '510721',
  broker: 'KBS',
  turnover: '£1.2m',
  ebitda: '£305k'
});
const duplicateResult = context.compareDeals_(duplicateDeal, {
  company: 'Northwest Managed IT Services',
  reference: 'KBS 510721',
  broker: 'KBS Corporate',
  turnover: 1200000,
  ebitda: 305000
});
assert.ok(
  duplicateResult.confidence >= 0.9,
  `Expected duplicate confidence >= 0.9, received ${duplicateResult.confidence}`
);

console.log('Local smoke tests passed.');
