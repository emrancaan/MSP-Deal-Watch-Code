/** Broker detection, parser routing and ingestion. */
function parseOpportunityEmail_(message) {
  const subject = cleanText_(message.getSubject());
  const body = cleanText_(message.getPlainBody());
  const from = cleanText_(message.getFrom());
  const broker = detectBroker_(from, subject, body);
  let deal;
  if (broker.name === 'KBS') deal = parseKbsOpportunity_(subject, body, from);
  else if (broker.name === 'BCMS') deal = parseBcmsOpportunity_(subject, body, from);
  else deal = parseGenericOpportunity_(subject, body, from);
  deal.source = 'Gmail';
  deal.sourceMessageId = message.getId();
  deal.sourceThreadId = message.getThread().getId();
  deal.sourceDate = message.getDate();
  deal.rawSubject = subject;
  deal.rawBody = body;
  deal.broker = deal.broker || broker.name;
  deal.brokerConfidence = Math.max(Number(deal.brokerConfidence || 0), Number(broker.confidence || 0));
  return normalizeDeal_(deal);
}

function detectBroker_(from, subject, body) {
  const text = normalize_(`${from} ${subject} ${body}`);
  const rules = [
    ['KBS', 0.98, /kbs corporate|kbs corporate sales|kbs\.co\.uk/],
    ['BCMS', 0.98, /\bbcms\b|bcms\.com/],
    ['BusinessesForSale', 0.95, /businessesforsale|businesses for sale/],
    ['Hilton Smythe', 0.95, /hilton smythe|hiltonsmythe/],
    ['Christie & Co', 0.95, /christie and co|christie & co|christie\.com/],
    ['Knightsbridge', 0.92, /knightsbridge business sales|knightsbridge/]
  ];
  for (const rule of rules) if (rule[2].test(text)) return { name: rule[0], confidence: rule[1] };
  return { name: 'Generic / Unknown', confidence: 0.35 };
}

function ingestOpportunityEmail_(message) {
  const deal = parseOpportunityEmail_(message);
  const validation = validateDeal_(deal);
  deal.warnings = validation.warnings;
  if (!validation.valid) return { created: false, updated: false, duplicate: false, deal, validation };
  const duplicate = findPotentialDealDuplicate_(deal);
  if (duplicate && duplicate.confidence >= 0.9) {
    mergeDealIntoPipelineRow_(duplicate.row, deal);
    return { created: false, updated: true, duplicate: true, deal, duplicate, validation };
  }
  const row = appendDealToPipeline_(deal);
  return { created: true, updated: false, duplicate: false, row, deal, validation };
}

function isLikelyOpportunityEmail_(subject, body) {
  return /opportunity|business for sale|acquisition|turnover|ebitda|asking price|managed service provider/.test(normalize_(`${subject} ${body}`));
}
