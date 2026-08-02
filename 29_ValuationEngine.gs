/** MSP Deal Watch CRM - Sprint 3 */

function calculateIndicativeValuation_(input) {
  const ebitda = Number(input.ebitda) || 0;
  const revenue = Number(input.revenue) || 0;
  const recurringPercent = Number(input.recurringPercent) || 0;
  const growthPercent = Number(input.growthPercent) || 0;
  const riskScore = Number(input.riskScore) || 50;
  let targetMultiple = 3;

  if (recurringPercent >= 75) targetMultiple += 0.8;
  else if (recurringPercent >= 50) targetMultiple += 0.4;
  if (growthPercent >= 15) targetMultiple += 0.5;
  else if (growthPercent >= 5) targetMultiple += 0.2;
  if (riskScore >= 80) targetMultiple += 0.4;
  else if (riskScore < 50) targetMultiple -= 0.5;

  targetMultiple = Math.max(2, Math.min(5.5, targetMultiple));
  const fairValue = ebitda ? ebitda * targetMultiple : revenue * 0.5;
  return {
    targetMultiple: round2_(targetMultiple),
    fairValue: Math.round(fairValue),
    suggestedOffer: Math.round(fairValue * 0.9),
    maximumPrice: Math.round(fairValue * 1.05),
    walkAwayPrice: Math.round(fairValue * 1.15)
  };
}
