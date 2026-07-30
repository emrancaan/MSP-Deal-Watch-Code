/** KBS parser. */
function parseKbsOpportunity_(subject, body, from) {
  const deal = parseGenericOpportunity_(subject, body, from);
  const text = `${subject}\n${body}`;
  deal.parserName = 'KBS'; deal.parserConfidence = 0.88; deal.broker = 'KBS'; deal.brokerConfidence = 0.98;
  deal.reference = firstMatch_(text, [/\bKBS\s*(?:ref|reference|opportunity)?\s*[:#-]?\s*(\d{4,})/i, /\b(?:reference|ref)\s*[:#-]?\s*(\d{4,})/i]) || deal.reference;
  return normalizeDeal_(deal);
}
