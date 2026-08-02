/** MSP Deal Watch CRM - Sprint 3 */

function analyseVendorDependencies_(input) {
  let score = 100;
  const findings = [];
  const vendors = input.vendors || [];
  const topVendorPercent = Number(input.topVendorPercent) || 0;

  if (!vendors.length) {
    score -= 20;
    findings.push('Vendor list missing');
  }
  if (topVendorPercent >= 60) {
    score -= 30;
    findings.push('High dependency on one vendor');
  } else if (topVendorPercent >= 40) {
    score -= 15;
    findings.push('Moderate vendor concentration');
  }

  const strategicVendors = vendors.filter(name =>
    /Microsoft|Cisco|Fortinet|Palo Alto|Datto|Kaseya|ConnectWise|NinjaOne|HaloPSA/i.test(name)
  );
  if (!strategicVendors.length) {
    score -= 10;
    findings.push('No strategic MSP vendors detected');
  }

  return {
    score: Math.max(0, score),
    risk: riskBand_(score),
    strategicVendors,
    findings
  };
}
