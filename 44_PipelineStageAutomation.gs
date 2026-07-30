/** Conservative pipeline-stage automation. */

function maybeAdvancePipelineStageS456_(sheet, rowNumber, deal, analysis) {
  if (String(getSettingS456_('Auto Advance Pipeline', 'FALSE')).toUpperCase() !== 'TRUE') return;

  const map = getHeaderMapS456_(sheet);
  if (!map['Stage']) return;
  const current = String(deal['Stage'] || '');
  const next = recommendNextStageS456_(current, analysis);
  if (next && next !== current) {
    sheet.getRange(rowNumber, map['Stage']).setValue(next);
    appendTimelineS456_({
      company: analysis.deal.company,
      reference: analysis.deal.reference,
      eventType: 'Stage changed',
      event: `${current || 'Blank'} → ${next}`,
      source: 'Sprint 6 automation'
    });
  }
}

function recommendNextStageS456_(current, analysis) {
  const stage = String(current || '').trim();
  if (!stage || stage === 'New Opportunity') return 'Initial Review';
  if (stage === 'Initial Review' && analysis.ddCompletion > 0) return 'Due Diligence';
  if (stage === 'Due Diligence' && analysis.ddCompletion >= 80 &&
      ['BUY','WATCH'].includes(analysis.committee.recommendation)) {
    return 'Offer Preparation';
  }
  return stage;
}

function appendTimelineS456_(event) {
  const sheet = getOrCreateSheetS456_('Deal Timeline');
  const h = getHeaderMapS456_(sheet);
  const row = new Array(sheet.getLastColumn()).fill('');
  const values = {
    'Date': new Date(),
    'Company': event.company || '',
    'Reference': event.reference || '',
    'Event Type': event.eventType || '',
    'Event': event.event || '',
    'Source': event.source || '',
    'Link': event.link || ''
  };
  Object.keys(values).forEach(k => { if (h[k]) row[h[k]-1] = values[k]; });
  sheet.appendRow(row);
}
