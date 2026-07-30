/**
 * MSP Deal Watch CRM — Sprint 1
 * Multi-signal duplicate detection.
 */

function findPotentialDealDuplicate_(deal) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();

  if (values.length < 2) return null;

  const header = headerMap_(values[0]);
  let best = null;

  for (let i = 1; i < values.length; i++) {
    const row = values[i];

    const candidate = {
      company: valueByHeader_(row, header, 'Company / Opportunity'),
      broker: valueByHeader_(row, header, 'Broker / Contact'),
      reference: valueByHeader_(row, header, 'Listing Ref / URL'),
      turnover: parseMoneyLike_(
        valueByHeader_(row, header, 'Turnover')
      ),
      ebitda: parseMoneyLike_(
        valueByHeader_(row, header, 'EBITDA / SDE')
      ),
      country: valueByHeader_(row, header, 'Country')
    };

    const result = compareDeals_(deal, candidate);

    if (!best || result.confidence > best.confidence) {
      best = {
        row: i + 1,
        confidence: result.confidence,
        reasons: result.reasons
      };
    }
  }

  return best && best.confidence >= 0.6 ? best : null;
}

function compareDeals_(deal, candidate) {
  let points = 0;
  let possible = 0;
  const reasons = [];

  let referenceMatched = false;
  let brokerMatched = false;

  const dealReference = extractReferenceKey_(deal.reference);
  const candidateReference = extractReferenceKey_(candidate.reference);

  if (dealReference && candidateReference) {
    possible += 5;

    if (dealReference === candidateReference) {
      points += 5;
      referenceMatched = true;
      reasons.push('Reference match');
    }
  }

  if (deal.company && candidate.company) {
    possible += 4;

    const similarity = tokenSimilarity_(
      deal.company,
      candidate.company
    );

    points += 4 * similarity;

    if (similarity >= 0.75) {
      reasons.push('Company/title similarity');
    }
  }

  if (deal.broker && candidate.broker) {
    possible += 1;

    const dealBroker = normalize_(deal.broker);
    const candidateBroker = normalize_(candidate.broker);

    if (
      candidateBroker.includes(dealBroker) ||
      dealBroker.includes(candidateBroker)
    ) {
      points += 1;
      brokerMatched = true;
      reasons.push('Broker match');
    }
  }

  if (deal.turnoverAmount && candidate.turnover) {
    possible += 1;

    const tolerance =
      Math.abs(deal.turnoverAmount - candidate.turnover) /
      Math.max(deal.turnoverAmount, candidate.turnover);

    if (tolerance <= 0.05) {
      points += 1;
      reasons.push('Turnover match');
    }
  }

  if (deal.ebitdaAmount && candidate.ebitda) {
    possible += 1;

    const tolerance =
      Math.abs(deal.ebitdaAmount - candidate.ebitda) /
      Math.max(deal.ebitdaAmount, candidate.ebitda);

    if (tolerance <= 0.08) {
      points += 1;
      reasons.push('EBITDA match');
    }
  }

  let confidence = possible ? points / possible : 0;

  /*
   * An exact listing reference from the same broker is stronger
   * evidence than company-name formatting differences.
   */
  if (referenceMatched && brokerMatched) {
    confidence = Math.max(confidence, 0.95);
  } else if (referenceMatched) {
    confidence = Math.max(confidence, 0.90);
  }

  return {
    confidence: Math.min(1, confidence),
    reasons
  };
}

function extractReferenceKey_(value) {
  const text = String(value || '')
    .toUpperCase()
    .replace(/https?:\/\/\S+/g, ' ');

  const numericMatches = text.match(/\b\d{4,}\b/g);

  if (numericMatches && numericMatches.length) {
    return numericMatches[numericMatches.length - 1];
  }

  return normalize_(text)
    .replace(/\b(reference|ref|opportunity|listing|kbs|bcms)\b/g, ' ')
    .replace(/\s+/g, '')
    .trim();
}

function tokenSimilarity_(left, right) {
  const normalizeTokens = value => {
    const normalized = normalizeCompany_(value)
      .replace(/\bnorth west\b/g, 'northwest')
      .replace(/\bnorth east\b/g, 'northeast')
      .replace(/\bsouth west\b/g, 'southwest')
      .replace(/\bsouth east\b/g, 'southeast')
      .replace(/\bit services\b/g, 'itservices')
      .replace(/\bmanaged services\b/g, 'managedservices');

    return new Set(
      normalized
        .split(' ')
        .filter(token => token.length >= 3)
    );
  };

  const a = normalizeTokens(left);
  const b = normalizeTokens(right);

  if (!a.size || !b.size) return 0;

  const intersection = [...a]
    .filter(token => b.has(token))
    .length;

  const union = new Set([...a, ...b]).size;

  return union ? intersection / union : 0;
}
