function refreshDealWatchDashboard() {
  const pipeline = getSheet_(DW.SHEETS.PIPELINE);
  const dashboard = getSheet_(DW.SHEETS.DASHBOARD);
  const values = pipeline.getDataRange().getDisplayValues();
  const header = values.length ? headerMap_(values[0]) : {};
  const rows = values.slice(1).filter(row => row.some(Boolean));

  let high = 0, medium = 0, low = 0, totalScore = 0, scored = 0;
  let active = 0, closed = 0, replies = 0, nda = 0, ims = 0, followUps = 0;
  const now = new Date();
  const countries = {};
  const statuses = {};

  rows.forEach(row => {
    const rawScore = valueByHeader_(row, header, 'Score / 100');
    const status = valueByHeader_(row, header, 'Current Status') || 'Unspecified';
    const country = valueByHeader_(row, header, 'Country') || 'Unspecified';
    const reply = normalize_(valueByHeader_(row, header, 'Reply Received'));
    const followUp = parseDate_(valueByHeader_(row, header, 'Next Follow-up'));

    if (String(rawScore).trim() !== '') {
      const score = Number(rawScore);
      if (!Number.isFinite(score)) {
        throw new Error(`Invalid Score / 100 value: ${rawScore}`);
      }
      scored += 1;
      totalScore += score;
      if (score >= 80) high += 1;
      else if (score >= 60) medium += 1;
      else low += 1;
    }

    if (/closed|withdrawn|rejected/i.test(status)) closed += 1;
    else active += 1;

    if (/yes|received|requested/.test(reply)) replies += 1;
    if (/nda signed/i.test(status)) nda += 1;
    if (/\bim received\b|information memorandum/i.test(status)) ims += 1;
    if (followUp && followUp <= now && !/closed|withdrawn|rejected/i.test(status)) followUps += 1;

    countries[country] = (countries[country] || 0) + 1;
    statuses[status] = (statuses[status] || 0) + 1;
  });

  const average = scored ? Math.round((totalScore / scored) * 10) / 10 : 0;

  dashboard.clearContents();
  const top = [
    ['MSP DEAL WATCH — WEEKLY DASHBOARD', ''],
    ['Last updated', formatDateTime_(new Date())],
    ['Scoring model', '100 points'],
    ['', ''],
    ['Metric', 'Value'],
    ['Total opportunities', rows.length],
    ['Active opportunities', active],
    ['Average score / 100', average],
    ['High priority (80–100)', high],
    ['Medium priority (60–79)', medium],
    ['Low priority (0–59)', low],
    ['Replies received', replies],
    ['NDAs signed', nda],
    ['Information Memoranda received', ims],
    ['Follow-ups due', followUps],
    ['Closed / withdrawn', closed]
  ];

  dashboard.getRange(1, 1, top.length, 2).setValues(top);
  let start = top.length + 3;

  const countryRows = Object.entries(countries).sort((a,b) => b[1]-a[1]);
  dashboard.getRange(start, 1, 1, 2).setValues([['Opportunities by country', 'Count']]);
  if (countryRows.length) dashboard.getRange(start + 1, 1, countryRows.length, 2).setValues(countryRows);

  start += countryRows.length + 3;
  const statusRows = Object.entries(statuses).sort((a,b) => b[1]-a[1]);
  dashboard.getRange(start, 1, 1, 2).setValues([['Pipeline status', 'Count']]);
  if (statusRows.length) dashboard.getRange(start + 1, 1, statusRows.length, 2).setValues(statusRows);

  dashboard.autoResizeColumns(1, 2);
  dashboard.setFrozenRows(1);
}
