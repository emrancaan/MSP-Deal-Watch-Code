/** MSP Deal Watch CRM - Sprint 3 */

function analyseTechnicalDueDiligence_(input) {
  let score = 40;
  const findings = [];
  const technologies = input.technologies || [];
  const certifications = input.certifications || [];

  ['Microsoft 365', 'Azure', 'Cisco', 'Fortinet', 'Palo Alto'].forEach(name => {
    if (technologies.includes(name)) score += 5;
  });
  if (technologies.some(name => /Datto|Kaseya|ConnectWise|NinjaOne|HaloPSA/.test(name))) {
    score += 8;
  }
  if (certifications.includes('ISO 27001')) score += 10;
  if (certifications.includes('Cyber Essentials Plus')) score += 8;
  else if (certifications.includes('Cyber Essentials')) score += 5;

  if (/poor|missing/.test(normalize_(input.documentationQuality || ''))) {
    score -= 15;
    findings.push('Weak documentation');
  }
  if (/high|legacy/.test(normalize_(input.legacyDependency || ''))) {
    score -= 15;
    findings.push('Legacy dependency');
  }
  if (/high|advanced/.test(normalize_(input.automationLevel || ''))) {
    score += 10;
  } else if (/low|manual/.test(normalize_(input.automationLevel || ''))) {
    score -= 10;
    findings.push('Low automation maturity');
  }

  score = Math.max(0, Math.min(100, score));
  return { score, risk: riskBand_(score), findings };
}
