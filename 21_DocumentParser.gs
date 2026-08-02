/** MSP Deal Watch CRM - Sprint 3 */

function parseDueDiligenceText_(text) {
  const normalizedText = cleanText_(text);
  return {
    turnover: firstMatch_(normalizedText, [
      /(?:turnover|revenue|sales)\s*[:-]?\s*([£€$]?\s*[\d,.]+\s*(?:k|m|million|thousand)?)/i
    ]),
    ebitda: firstMatch_(normalizedText, [
      /(?:adjusted\s+)?ebitda\s*[:-]?\s*([£€$]?\s*[\d,.]+\s*(?:k|m|million|thousand)?)/i
    ]),
    grossMargin: firstMatch_(normalizedText, [
      /gross margin\s*[:-]?\s*(\d+(?:\.\d+)?%)/i
    ]),
    employees: firstMatch_(normalizedText, [
      /(?:employees|staff|headcount)\s*[:-]?\s*(\d+)/i
    ]),
    customerCount: firstMatch_(normalizedText, [
      /(?:customers|clients)\s*[:-]?\s*(\d+)/i
    ]),
    topCustomerPercent: firstMatch_(normalizedText, [
      /(?:largest|top) customer\s*[:-]?\s*(\d+(?:\.\d+)?%)/i
    ]),
    ownerDependency: detectOwnerDependencyFromText_(normalizedText),
    technologies: detectTechnologyStack_(normalizedText),
    certifications: detectCertifications_(normalizedText)
  };
}

function detectOwnerDependencyFromText_(text) {
  const normalizedText = normalize_(text);
  if (/owner dependent|founder led|shareholder dependency/.test(normalizedText)) return 'High';
  if (/second tier management|management team|general manager/.test(normalizedText)) return 'Moderate';
  if (/owner passive|independent management/.test(normalizedText)) return 'Low';
  return 'Unknown';
}

function detectTechnologyStack_(text) {
  const normalizedText = normalize_(text);
  return [
    ['Microsoft 365', /microsoft 365|office 365|m365/],
    ['Azure', /\bazure\b/],
    ['AWS', /\baws\b/],
    ['Cisco', /\bcisco\b/],
    ['Fortinet', /fortinet|fortigate/],
    ['Palo Alto', /palo alto/],
    ['VMware', /vmware/],
    ['Datto', /datto/],
    ['Kaseya', /kaseya/],
    ['ConnectWise', /connectwise/],
    ['NinjaOne', /ninjaone|ninja rmm/],
    ['HaloPSA', /halopsa|halo psa/]
  ].filter(([, pattern]) => pattern.test(normalizedText)).map(([name]) => name);
}

function detectCertifications_(text) {
  const normalizedText = normalize_(text);
  return [
    ['ISO 27001', /iso 27001|iso27001/],
    ['Cyber Essentials Plus', /cyber essentials plus/],
    ['Cyber Essentials', /cyber essentials/],
    ['SOC 2', /soc 2|soc2/],
    ['Microsoft Partner', /microsoft partner|solutions partner/],
    ['Cisco Partner', /cisco partner/]
  ].filter(([, pattern]) => pattern.test(normalizedText)).map(([name]) => name);
}
