/** BCMS parser. */
function parseBcmsOpportunity_(subject, body, from) {
  const deal = parseGenericOpportunity_(subject, body, from);
  const text = `${subject}\n${body}`;
  deal.parserName = 'BCMS'; deal.parserConfidence = 0.84; deal.broker = 'BCMS'; deal.brokerConfidence = 0.98;
  deal.reference = firstMatch_(text, [/(?:project|opportunity|reference|ref)\s*[:#-]?\s*([A-Z0-9-]{4,})/i]) || deal.reference;
  return normalizeDeal_(deal);
}
