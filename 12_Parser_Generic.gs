/** Generic broker parser. */
function parseGenericOpportunity_(subject, body, from) {
  const deal = createEmptyDeal_();
  const text = `${subject}\n${body}`;
  deal.parserName = 'Generic'; deal.parserConfidence = 0.55;
  deal.brokerContact = extractSenderName_(from);
  deal.brokerEmail = extractEmails_(from)[0] || '';
  deal.reference = firstMatch_(text, [/(?:reference|ref|listing id|listing ref|opportunity)\s*[:#-]?\s*([A-Z0-9-]{4,})/i]);
  deal.turnover = firstMatch_(text, [/(?:turnover|revenue|sales)\s*[:\-]?\s*([£€$]?\s*[\d,.]+\s*(?:k|m|million|thousand)?)/i]);
  deal.ebitda = firstMatch_(text, [/(?:adjusted\s+)?(?:ebitda|sde|operating profit)\s*[:\-]?\s*([£€$]?\s*[\d,.]+\s*(?:k|m|million|thousand)?)/i]);
  deal.askingPrice = firstMatch_(text, [/(?:asking price|guide price|price)\s*[:\-]?\s*([£€$]?\s*[\d,.]+\s*(?:k|m|million|thousand)?|offers invited|poa)/i]);
  deal.recurringRevenue = firstMatch_(text, [/(?:recurring revenue|contracted revenue|mrr|arr)\s*[:\-]?\s*([^\n\r.]{1,80})/i]);
  deal.region = firstMatch_(text, [/(?:location|region|based in|area)\s*[:\-]?\s*([^\n\r.]{2,80})/i]);
  deal.sector = detectSectorFromText_(text);
  deal.transactionStructure = detectTransactionStructure_(text);
  deal.sellerMotivation = detectSellerMotivation_(text);
  deal.aiUpside = detectAiUpside_(text);
  deal.cyberCloudUpside = detectCyberCloudUpside_(text);
  deal.opportunityTitle = cleanText_(subject).replace(/^(re|fw|fwd)\s*:\s*/i, '') || deal.sector;
  deal.company = deal.opportunityTitle;
  return normalizeDeal_(deal);
}

function firstMatch_(text, patterns) {
  for (const pattern of patterns) { const m = String(text || '').match(pattern); if (m && m[1]) return cleanText_(m[1]); }
  return '';
}

function detectSectorFromText_(text) {
  const n = normalize_(text);
  const rules = [
    ['Managed Service Provider', /\bmsp\b|managed service provider|managed it services/],
    ['IT Support', /it support|outsourced it|helpdesk services/],
    ['Cybersecurity', /cyber security|cybersecurity|soc services|penetration testing/],
    ['Cloud Services', /cloud services|azure partner|aws partner|microsoft cloud/],
    ['Network Infrastructure', /network infrastructure|networking services|cisco partner/],
    ['Telecommunications', /telecom|telecommunications|voip|unified communications/],
    ['B2B SaaS', /\bsaas\b|software as a service/]
  ];
  for (const r of rules) if (r[1].test(n)) return r[0];
  return 'IT / Technology';
}
function detectTransactionStructure_(text) {
  const n = normalize_(text), out = [];
  if (/seller finance|vendor finance/.test(n)) out.push('Seller finance');
  if (/earn out|earnout/.test(n)) out.push('Earn-out');
  if (/staged acquisition|deferred consideration/.test(n)) out.push('Staged payment');
  if (/minority investment/.test(n)) out.push('Minority investment');
  if (/offers invited/.test(n)) out.push('Offers invited');
  return out.join('; ');
}
function detectSellerMotivation_(text) {
  const n = normalize_(text);
  if (/retirement|retiring/.test(n)) return 'Retirement';
  if (/succession/.test(n)) return 'Succession';
  if (/health reasons/.test(n)) return 'Health';
  if (/relocation/.test(n)) return 'Relocation';
  return '';
}
function detectAiUpside_(text) {
  const n = normalize_(text);
  if (/manual process|labour intensive|legacy workflow|high admin/.test(n)) return 'High';
  if (/automation|data services|service desk|support tickets|reporting/.test(n)) return 'Medium';
  return 'To assess';
}
function detectCyberCloudUpside_(text) {
  const n = normalize_(text);
  if (/msp|it support|network|microsoft 365|azure|cloud|cyber/.test(n)) return 'High';
  if (/software|technology|telecom/.test(n)) return 'Medium';
  return 'To assess';
}
