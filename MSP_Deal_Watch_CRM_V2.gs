/**
 * MSP DEAL WATCH CRM — VERSION 2
 * Bound Google Apps Script for the "MSP Deal Watch Tracker" spreadsheet.
 *
 * Safety:
 * - Never sends email automatically.
 * - Creates draft suggestions in the Draft Queue only.
 * - Saves supported attachments to Google Drive when enabled.
 *
 * Install:
 * 1. Replace the Version 1 code with this file.
 * 2. Save.
 * 3. Run installDealWatchAutomationV2().
 * 4. Approve permissions and refresh the spreadsheet.
 */

const DW = Object.freeze({
  VERSION: '2.0.0',
  TZ: 'Europe/London',
  SHEETS: Object.freeze({
    PIPELINE: 'Deal Pipeline',
    CONTACTS: 'Contacts',
    COMMS: 'Communications',
    DD: 'Due Diligence',
    DASHBOARD: 'Weekly Dashboard',
    DRAFTS: 'Draft Queue',
    SETTINGS: 'Settings'
  }),
  DEFAULTS: Object.freeze({
    LABEL: 'DealWatch',
    ROOT_FOLDER: 'MSP Deal Watch Documents',
    SAVE_ATTACHMENTS: true,
    HIGH_PRIORITY_SCORE: 9,
    FOLLOW_UP_DAYS: 7,
    GMAIL_LOOKBACK_DAYS: 30,
    MAX_THREADS_PER_RUN: 100
  }),
  SUPPORTED_ATTACHMENT_TYPES: Object.freeze([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/csv'
  ])
});

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('MSP CRM')
    .addItem('Run full CRM sync', 'runDealWatchV2')
    .addItem('Sync Gmail only', 'syncDealWatchGmail')
    .addItem('Refresh dashboard', 'refreshDealWatchDashboard')
    .addItem('Recalculate deal scores', 'recalculateAllDealScores')
    .addItem('Find possible duplicates', 'flagPossibleDuplicates')
    .addSeparator()
    .addItem('Install / repair Version 2', 'installDealWatchAutomationV2')
    .addItem('Remove Version 2 triggers', 'removeDealWatchTriggers')
    .addToUi();
}

function installDealWatchAutomationV2() {
  const lock = LockService.getDocumentLock();
  lock.waitLock(30000);

  try {
    validateRequiredSheets_();
    ensureSettings_();
    ensureV2Headers_();
    ensureRootFolder_();
    removeDealWatchTriggers();

    ScriptApp.newTrigger('runDealWatchV2')
      .timeBased()
      .everyHours(3)
      .create();

    PropertiesService.getDocumentProperties().setProperties({
      DW_VERSION: DW.VERSION,
      DW_INSTALLED_AT: new Date().toISOString(),
      DW_LAST_GMAIL_SYNC_MS: String(Date.now() - 24 * 60 * 60 * 1000)
    }, false);

    runDealWatchV2();
    SpreadsheetApp.getActive().toast(
      'Version 2 installed. Gmail sync runs every 3 hours.',
      'MSP Deal Watch',
      8
    );
  } finally {
    lock.releaseLock();
  }
}

function removeDealWatchTriggers() {
  const names = new Set([
    'runDealWatchV2',
    'syncDealWatchGmail',
    'runDealWatchAutomation'
  ]);

  ScriptApp.getProjectTriggers().forEach(trigger => {
    if (names.has(trigger.getHandlerFunction())) {
      ScriptApp.deleteTrigger(trigger);
    }
  });
}

function runDealWatchV2() {
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(1000)) return;

  try {
    validateRequiredSheets_();
    const stats = syncDealWatchGmail();
    recalculateAllDealScores();
    flagPossibleDuplicates();
    refreshDealWatchDashboard();

    PropertiesService.getDocumentProperties().setProperty(
      'DW_LAST_FULL_RUN',
      new Date().toISOString()
    );

    SpreadsheetApp.getActive().toast(
      `Processed ${stats.threads} thread(s), ${stats.messages} message(s), ${stats.attachments} attachment(s).`,
      'MSP Deal Watch V2',
      8
    );
  } catch (err) {
    logSystemError_(err);
    throw err;
  } finally {
    lock.releaseLock();
  }
}

function syncDealWatchGmail() {
  const ss = SpreadsheetApp.getActive();
  const cfg = getSettings_();
  const label = getOrCreateLabel_(cfg.gmailLabel);
  const props = PropertiesService.getDocumentProperties();

  const lastSyncMs = Number(
    props.getProperty('DW_LAST_GMAIL_SYNC_MS') ||
    (Date.now() - cfg.gmailLookbackDays * 86400000)
  );

  const afterDate = Utilities.formatDate(
    new Date(lastSyncMs - 3600000),
    DW.TZ,
    'yyyy/MM/dd'
  );

  const query = `label:${escapeGmailQuery_(cfg.gmailLabel)} after:${afterDate}`;
  const threads = GmailApp.search(query, 0, cfg.maxThreadsPerRun);

  let messageCount = 0;
  let attachmentCount = 0;
  let newestMessageMs = lastSyncMs;

  threads.forEach(thread => {
    thread.getMessages().forEach(message => {
      const messageMs = message.getDate().getTime();
      if (messageMs <= lastSyncMs) return;

      const messageId = message.getId();
      if (communicationExists_(messageId)) {
        newestMessageMs = Math.max(newestMessageMs, messageMs);
        return;
      }

      const direction = isFromCurrentUser_(message) ? 'Outgoing' : 'Incoming';
      const subject = cleanText_(message.getSubject());
      const plainBody = cleanText_(message.getPlainBody()).slice(0, 12000);
      const sender = cleanText_(message.getFrom());
      const recipients = cleanText_(
        [message.getTo(), message.getCc()].filter(Boolean).join(', ')
      );

      const match = matchMessageToOpportunity_(
        subject,
        plainBody,
        sender,
        recipients
      );

      const classification = classifyMessage_(subject, plainBody, message);
      const savedFiles = cfg.saveAttachments
        ? saveSupportedAttachments_(message, match, cfg)
        : [];

      attachmentCount += savedFiles.length;
      messageCount += 1;

      logCommunication_({
        timestamp: message.getDate(),
        direction,
        company: match.company || '',
        contact: direction === 'Incoming' ? sender : recipients,
        subject,
        summary: summariseMessage_(plainBody, classification),
        messageId,
        threadId: thread.getId(),
        pipelineRef: match.ref || '',
        classification: classification.type,
        attachmentLinks: savedFiles.map(file => file.url).join('\n')
      });

      if (match.row) {
        updatePipelineFromMessage_(
          match.row,
          direction,
          classification,
          message.getDate(),
          savedFiles
        );
      }

      savedFiles.forEach(file => {
        logDueDiligenceDocument_(match, file, message.getDate(), classification);
      });

      if (
        direction === 'Incoming' &&
        cfg.requireApprovalBeforeReply &&
        classification.requiresReply
      ) {
        createDraftQueueItem_(match, message, classification);
      }

      newestMessageMs = Math.max(newestMessageMs, messageMs);
    });
  });

  props.setProperty('DW_LAST_GMAIL_SYNC_MS', String(newestMessageMs));

  return {
    threads: threads.length,
    messages: messageCount,
    attachments: attachmentCount,
    label: label.getName()
  };
}

function classifyMessage_(subject, body, message) {
  const text = `${subject}\n${body}`.toLowerCase();
  const attachments = message.getAttachments({
    includeInlineImages: false,
    includeAttachments: true
  });

  const hasPdf = attachments.some(a => a.getContentType() === 'application/pdf');
  const hasDocument = attachments.some(a =>
    DW.SUPPORTED_ATTACHMENT_TYPES.includes(a.getContentType())
  );

  const rules = [
    {
      type: 'Delivery failure',
      status: 'Contact problem',
      requiresReply: false,
      patterns: [
        /delivery status notification/,
        /undeliverable/,
        /mail delivery subsystem/,
        /address not found/,
        /delivery has failed/
      ]
    },
    {
      type: 'NDA request',
      status: 'NDA requested',
      requiresReply: true,
      patterns: [/\bnda\b/, /non[- ]disclosure/, /confidentiality agreement/]
    },
    {
      type: 'NDA completed',
      status: 'NDA signed',
      requiresReply: false,
      patterns: [
        /nda.*signed/,
        /signed.*nda/,
        /confidentiality agreement.*signed/
      ]
    },
    {
      type: 'Information Memorandum',
      status: 'IM received',
      requiresReply: true,
      patterns: [
        /information memorandum/,
        /\bim attached\b/,
        /sales memorandum/,
        /confidential information memorandum/,
        /\bcim\b/
      ]
    },
    {
      type: 'Buyer qualification',
      status: 'Qualification required',
      requiresReply: true,
      patterns: [
        /buyer profile/,
        /buyer qualification/,
        /proof of funds/,
        /funding evidence/,
        /complete.*form/
      ]
    },
    {
      type: 'Meeting request',
      status: 'Meeting proposed',
      requiresReply: true,
      patterns: [
        /schedule a call/,
        /arrange a call/,
        /book a call/,
        /meeting invitation/,
        /availability/
      ]
    },
    {
      type: 'Seller response',
      status: 'Reply received — review required',
      requiresReply: true,
      patterns: [/thank you for your interest/, /further information/, /your enquiry/]
    }
  ];

  for (const rule of rules) {
    if (rule.patterns.some(pattern => pattern.test(text))) {
      return {
        type: rule.type,
        status: rule.status,
        requiresReply: rule.requiresReply,
        hasDocument
      };
    }
  }

  if (hasPdf) {
    return {
      type: 'Document received',
      status: 'Document received — review required',
      requiresReply: true,
      hasDocument: true
    };
  }

  return {
    type: 'General correspondence',
    status: 'Reply received — review required',
    requiresReply: true,
    hasDocument
  };
}

function matchMessageToOpportunity_(subject, body, sender, recipients) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return {};

  const header = headerMap_(values[0]);
  const text = normalize_(`${subject} ${body} ${sender} ${recipients}`);

  let best = null;

  for (let i = 1; i < values.length; i++) {
    const row = values[i];
    const company = valueByHeader_(row, header, 'Company / Opportunity');
    const broker = valueByHeader_(row, header, 'Broker / Contact');
    const ref = valueByHeader_(row, header, 'Listing Ref / URL');

    let score = 0;
    const companyKey = normalize_(company);
    const brokerKey = normalize_(broker);
    const refKey = normalize_(ref);

    if (companyKey.length >= 5 && text.includes(companyKey)) score += 8;
    if (brokerKey.length >= 5 && text.includes(brokerKey)) score += 4;

    const refTokens = refKey
      .split(' ')
      .filter(token => token.length >= 5 && /\d/.test(token));

    if (refTokens.some(token => text.includes(token))) score += 10;

    if (!best || score > best.score) {
      best = {
        score,
        row: i + 1,
        company,
        ref
      };
    }
  }

  if (best && best.score >= 4) return best;

  const contactMatch = matchViaContacts_(sender, recipients);
  return contactMatch || {};
}

function matchViaContacts_(sender, recipients) {
  const sheet = getSheet_(DW.SHEETS.CONTACTS);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return null;

  const header = headerMap_(values[0]);
  const messageEmails = extractEmails_(`${sender},${recipients}`);

  for (let i = 1; i < values.length; i++) {
    const email = valueByHeader_(values[i], header, 'Email').toLowerCase();
    if (!email || !messageEmails.includes(email)) continue;

    const company = valueByHeader_(values[i], header, 'Company');
    const ref = valueByHeader_(values[i], header, 'Deal Pipeline Row / Ref');
    const pipelineRow = findPipelineRowByCompanyOrRef_(company, ref);

    if (pipelineRow) {
      return {
        row: pipelineRow,
        company,
        ref
      };
    }
  }
  return null;
}

function updatePipelineFromMessage_(rowNumber, direction, classification, date, files) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  const header = headerMap_(values);

  const updates = {};

  if (direction === 'Incoming') {
    updates['Reply Received'] = 'Yes';
    updates['Current Status'] = classification.status;
    updates['Next Action'] = nextActionForClassification_(classification.type);
    updates['Next Follow-up'] = addDays_(date, 3);
  } else {
    updates['Initial Email Sent'] = 'Yes';
    updates['Next Follow-up'] = addDays_(date, getSettings_().followUpDays);
  }

  if (files.length) {
    const existing = sheet
      .getRange(rowNumber, header['Notes'] + 1)
      .getDisplayValue();
    const names = files.map(file => file.name).join(', ');
    updates['Notes'] = `${existing}${existing ? '\n' : ''}Documents saved: ${names}`;
  }

  Object.keys(updates).forEach(name => {
    if (header[name] === undefined) return;
    sheet.getRange(rowNumber, header[name] + 1).setValue(updates[name]);
  });
}

function nextActionForClassification_(type) {
  const actions = {
    'Delivery failure': 'Find and verify an alternative contact address',
    'NDA request': 'Review and complete NDA',
    'NDA completed': 'Request or await Information Memorandum',
    'Information Memorandum': 'Review IM and financial information',
    'Buyer qualification': 'Complete buyer profile and funding information',
    'Meeting request': 'Review proposed meeting and approve response',
    'Document received': 'Review attached documents',
    'Seller response': 'Review incoming email and approve draft response',
    'General correspondence': 'Review incoming email and approve draft response'
  };
  return actions[type] || 'Review correspondence';
}

function createDraftQueueItem_(match, message, classification) {
  const sheet = getSheet_(DW.SHEETS.DRAFTS);
  const header = ensureHeaderRow_(sheet, [
    'Created',
    'Company / Opportunity',
    'To',
    'Subject',
    'Draft Reply',
    'Reason',
    'Pipeline Ref',
    'Approval Status',
    'Gmail Message ID'
  ]);

  if (draftExists_(message.getId())) return;

  const reply = buildDraftSuggestion_(match, message, classification);
  const row = new Array(header.length).fill('');

  setByHeader_(row, header, 'Created', new Date());
  setByHeader_(row, header, 'Company / Opportunity', match.company || '');
  setByHeader_(row, header, 'To', message.getFrom());
  setByHeader_(row, header, 'Subject', `Re: ${message.getSubject()}`);
  setByHeader_(row, header, 'Draft Reply', reply);
  setByHeader_(row, header, 'Reason', classification.type);
  setByHeader_(row, header, 'Pipeline Ref', match.ref || '');
  setByHeader_(row, header, 'Approval Status', 'Awaiting user approval');
  setByHeader_(row, header, 'Gmail Message ID', message.getId());

  sheet.appendRow(row);
}

function buildDraftSuggestion_(match, message, classification) {
  const company = match.company || 'the opportunity';
  const greetingName = extractSenderName_(message.getFrom());
  const greeting = greetingName ? `Dear ${greetingName},` : 'Hello,';

  const bodyByType = {
    'NDA request':
      `Thank you for sending the confidentiality documentation regarding ${company}. I will review it and return the completed document shortly.`,
    'Information Memorandum':
      `Thank you for sending the Information Memorandum for ${company}. I will review the business, financial information and transaction considerations and come back with any initial questions.`,
    'Buyer qualification':
      `Thank you. I will review and complete the requested buyer qualification information. Please let me know whether you require a particular format for proof of funds or acquisition funding evidence.`,
    'Meeting request':
      `Thank you for suggesting a discussion regarding ${company}. I am interested in progressing the opportunity and will confirm suitable availability after reviewing the proposed times.`,
    'Delivery failure':
      `This item requires a verified alternative contact address. No reply should be sent to the failed address.`,
    'Document received':
      `Thank you for sending the documents relating to ${company}. I will review them and return with any initial questions.`,
    'General correspondence':
      `Thank you for your response regarding ${company}. I remain interested in exploring the opportunity and will review the information provided before replying in detail.`
  };

  return [
    greeting,
    '',
    bodyByType[classification.type] || bodyByType['General correspondence'],
    '',
    getSettings_().ownerOperatorParagraph,
    '',
    'Kind regards,',
    'Muhammad Imran'
  ].join('\n');
}

function saveSupportedAttachments_(message, match, cfg) {
  const attachments = message.getAttachments({
    includeInlineImages: false,
    includeAttachments: true
  });

  if (!attachments.length) return [];

  const root = ensureRootFolder_();
  const dealFolder = getOrCreateDealFolder_(
    root,
    match.company || `Unmatched - ${Utilities.formatDate(message.getDate(), DW.TZ, 'yyyy-MM-dd')}`
  );

  return attachments
    .filter(attachment =>
      DW.SUPPORTED_ATTACHMENT_TYPES.includes(attachment.getContentType())
    )
    .map(attachment => {
      const safeName = sanitizeFilename_(attachment.getName() || 'attachment');
      const existing = dealFolder.getFilesByName(safeName);
      const file = existing.hasNext()
        ? existing.next()
        : dealFolder.createFile(attachment.copyBlob().setName(safeName));

      return {
        name: file.getName(),
        url: file.getUrl(),
        mimeType: file.getMimeType(),
        id: file.getId()
      };
    });
}

function logCommunication_(item) {
  const sheet = getSheet_(DW.SHEETS.COMMS);
  const header = ensureHeaderRow_(sheet, [
    'Date / Time',
    'Direction',
    'Company / Opportunity',
    'Contact',
    'Subject',
    'Summary',
    'Gmail Message ID',
    'Gmail Thread ID',
    'Pipeline Ref',
    'Classification',
    'Attachment Links'
  ]);

  const row = new Array(header.length).fill('');
  setByHeader_(row, header, 'Date / Time', item.timestamp);
  setByHeader_(row, header, 'Direction', item.direction);
  setByHeader_(row, header, 'Company / Opportunity', item.company);
  setByHeader_(row, header, 'Contact', item.contact);
  setByHeader_(row, header, 'Subject', item.subject);
  setByHeader_(row, header, 'Summary', item.summary);
  setByHeader_(row, header, 'Gmail Message ID', item.messageId);
  setByHeader_(row, header, 'Gmail Thread ID', item.threadId);
  setByHeader_(row, header, 'Pipeline Ref', item.pipelineRef);
  setByHeader_(row, header, 'Classification', item.classification);
  setByHeader_(row, header, 'Attachment Links', item.attachmentLinks);
  sheet.appendRow(row);
}

function logDueDiligenceDocument_(match, file, date, classification) {
  const sheet = getSheet_(DW.SHEETS.DD);
  const header = ensureHeaderRow_(sheet, [
    'Date Received',
    'Company / Opportunity',
    'Document Type',
    'Document Name',
    'Drive Link',
    'Pipeline Ref',
    'Review Status',
    'Notes'
  ]);

  if (dueDiligenceFileExists_(file.id)) return;

  const row = new Array(header.length).fill('');
  setByHeader_(row, header, 'Date Received', date);
  setByHeader_(row, header, 'Company / Opportunity', match.company || '');
  setByHeader_(row, header, 'Document Type', classification.type);
  setByHeader_(row, header, 'Document Name', file.name);
  setByHeader_(row, header, 'Drive Link', file.url);
  setByHeader_(row, header, 'Pipeline Ref', match.ref || '');
  setByHeader_(row, header, 'Review Status', 'Not reviewed');
  setByHeader_(row, header, 'Notes', `Drive file ID: ${file.id}`);
  sheet.appendRow(row);
}

function recalculateAllDealScores() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return;

  const header = headerMap_(values[0]);
  const scoreCol = header['Score / 10'];
  if (scoreCol === undefined) return;

  const scores = [];

  for (let i = 1; i < values.length; i++) {
    scores.push([calculateDealScore_(values[i], header)]);
  }

  if (scores.length) {
    sheet.getRange(2, scoreCol + 1, scores.length, 1).setValues(scores);
  }
}

function calculateDealScore_(row, header) {
  let score = 0;

  const sector = normalize_(valueByHeader_(row, header, 'Sector'));
  const recurring = normalize_(valueByHeader_(row, header, 'Recurring Revenue / MRR'));
  const structure = normalize_(valueByHeader_(row, header, 'Transaction Structure'));
  const motivation = normalize_(valueByHeader_(row, header, 'Seller Motivation'));
  const ai = normalize_(valueByHeader_(row, header, 'AI Upside'));
  const cyber = normalize_(valueByHeader_(row, header, 'Cyber / Cloud Upside'));
  const owner = normalize_(valueByHeader_(row, header, 'Owner Dependency'));
  const concentration = normalize_(valueByHeader_(row, header, 'Customer Concentration'));
  const turnover = parseMoneyLike_(valueByHeader_(row, header, 'Turnover'));
  const ebitda = parseMoneyLike_(valueByHeader_(row, header, 'EBITDA / SDE'));
  const asking = parseMoneyLike_(valueByHeader_(row, header, 'Asking Price'));

  if (/(msp|managed service|it support|network|cyber|cloud|telecom)/.test(sector)) score += 2.0;
  if (/(recurring|mrr|arr|contract)/.test(recurring)) score += 1.0;

  const recurringPct = parsePercentage_(recurring);
  if (recurringPct >= 60) score += 1.0;
  else if (recurringPct >= 30) score += 0.5;

  if (/(seller finance|vendor finance|earn.?out|staged|minority)/.test(structure)) score += 1.0;
  if (/(retirement|succession|lifestyle|health)/.test(motivation)) score += 0.5;
  if (/(high)/.test(ai)) score += 0.75;
  else if (/(medium)/.test(ai)) score += 0.4;
  if (/(high)/.test(cyber)) score += 0.75;
  else if (/(medium)/.test(cyber)) score += 0.4;

  if (/(low|moderate)/.test(owner)) score += 0.5;
  if (/(no client above|low|diversified)/.test(concentration)) score += 0.5;

  if (turnover >= 300000 && turnover <= 2000000) score += 0.75;
  if (ebitda >= 75000 && ebitda <= 400000) score += 0.75;

  if (asking > 0 && ebitda > 0) {
    const multiple = asking / ebitda;
    if (multiple <= 3) score += 1.0;
    else if (multiple <= 4) score += 0.6;
    else if (multiple >= 6) score -= 0.5;
  }

  return Math.max(0, Math.min(10, Math.round(score * 10) / 10));
}

function flagPossibleDuplicates() {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 3) return;

  const header = headerMap_(values[0]);
  const notesCol = header['Notes'];
  if (notesCol === undefined) return;

  const keys = new Map();

  for (let i = 1; i < values.length; i++) {
    const company = normalizeCompany_(
      valueByHeader_(values[i], header, 'Company / Opportunity')
    );
    const ref = normalize_(
      valueByHeader_(values[i], header, 'Listing Ref / URL')
    );

    const key = ref.length >= 6 ? ref : company;
    if (!key) continue;

    if (!keys.has(key)) keys.set(key, []);
    keys.get(key).push(i + 1);
  }

  keys.forEach(rows => {
    if (rows.length < 2) return;

    rows.forEach(rowNumber => {
      const cell = sheet.getRange(rowNumber, notesCol + 1);
      const oldValue = cell.getDisplayValue();
      const warning = `POSSIBLE DUPLICATE: also appears on row(s) ${rows.filter(r => r !== rowNumber).join(', ')}`;

      if (!oldValue.includes('POSSIBLE DUPLICATE:')) {
        cell.setValue(`${oldValue}${oldValue ? '\n' : ''}${warning}`);
      }
    });
  });
}

function refreshDealWatchDashboard() {
  const pipeline = getSheet_(DW.SHEETS.PIPELINE);
  const dashboard = getSheet_(DW.SHEETS.DASHBOARD);
  const values = pipeline.getDataRange().getDisplayValues();
  const header = values.length ? headerMap_(values[0]) : {};

  const dataRows = values.slice(1).filter(row => row.some(Boolean));
  const cfg = getSettings_();
  const now = new Date();

  const metrics = {
    total: dataRows.length,
    highPriority: 0,
    replies: 0,
    ndaSigned: 0,
    ims: 0,
    followUpsDue: 0,
    active: 0,
    closed: 0
  };

  const countries = {};
  const statuses = {};

  dataRows.forEach(row => {
    const score = Number(valueByHeader_(row, header, 'Score / 10')) || 0;
    const reply = normalize_(valueByHeader_(row, header, 'Reply Received'));
    const status = valueByHeader_(row, header, 'Current Status') || 'Unspecified';
    const country = valueByHeader_(row, header, 'Country') || 'Unspecified';
    const followUp = parseDate_(valueByHeader_(row, header, 'Next Follow-up'));

    if (score >= cfg.highPriorityScore) metrics.highPriority += 1;
    if (/yes|received|requested/.test(reply)) metrics.replies += 1;
    if (/nda signed/i.test(status)) metrics.ndaSigned += 1;
    if (/\bim received\b|information memorandum/i.test(status)) metrics.ims += 1;
    if (followUp && followUp <= now && !/closed|withdrawn|rejected/i.test(status)) {
      metrics.followUpsDue += 1;
    }
    if (/closed|withdrawn|rejected/i.test(status)) metrics.closed += 1;
    else metrics.active += 1;

    countries[country] = (countries[country] || 0) + 1;
    statuses[status] = (statuses[status] || 0) + 1;
  });

  dashboard.clearContents();

  const top = [
    ['MSP DEAL WATCH — WEEKLY DASHBOARD', ''],
    ['Last updated', formatDateTime_(new Date())],
    ['Version', DW.VERSION],
    ['', ''],
    ['Metric', 'Value'],
    ['Total opportunities', metrics.total],
    ['Active opportunities', metrics.active],
    ['High priority', metrics.highPriority],
    ['Replies received', metrics.replies],
    ['NDAs signed', metrics.ndaSigned],
    ['Information Memoranda received', metrics.ims],
    ['Follow-ups due', metrics.followUpsDue],
    ['Closed / withdrawn', metrics.closed]
  ];

  dashboard.getRange(1, 1, top.length, 2).setValues(top);

  let startRow = top.length + 3;
  const countryRows = Object.entries(countries)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => [name, count]);

  dashboard.getRange(startRow, 1, 1, 2).setValues([['Opportunities by country', 'Count']]);
  if (countryRows.length) {
    dashboard.getRange(startRow + 1, 1, countryRows.length, 2).setValues(countryRows);
  }

  startRow += countryRows.length + 3;

  const statusRows = Object.entries(statuses)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => [name, count]);

  dashboard.getRange(startRow, 1, 1, 2).setValues([['Pipeline status', 'Count']]);
  if (statusRows.length) {
    dashboard.getRange(startRow + 1, 1, statusRows.length, 2).setValues(statusRows);
  }

  dashboard.autoResizeColumns(1, 2);
  dashboard.setFrozenRows(1);
  dashboard.getRange('A1:B1').setFontWeight('bold').setFontSize(14);
  dashboard.getRange('A5:B5').setFontWeight('bold');
}

function ensureV2Headers_() {
  ensureHeaderRow_(getSheet_(DW.SHEETS.COMMS), [
    'Date / Time',
    'Direction',
    'Company / Opportunity',
    'Contact',
    'Subject',
    'Summary',
    'Gmail Message ID',
    'Gmail Thread ID',
    'Pipeline Ref',
    'Classification',
    'Attachment Links'
  ]);

  ensureHeaderRow_(getSheet_(DW.SHEETS.DD), [
    'Date Received',
    'Company / Opportunity',
    'Document Type',
    'Document Name',
    'Drive Link',
    'Pipeline Ref',
    'Review Status',
    'Notes'
  ]);

  ensureHeaderRow_(getSheet_(DW.SHEETS.DRAFTS), [
    'Created',
    'Company / Opportunity',
    'To',
    'Subject',
    'Draft Reply',
    'Reason',
    'Pipeline Ref',
    'Approval Status',
    'Gmail Message ID'
  ]);
}

function ensureSettings_() {
  const sheet = getSheet_(DW.SHEETS.SETTINGS);
  const values = sheet.getDataRange().getDisplayValues();
  const existing = new Set(values.map(row => String(row[0] || '').trim()));

  const rows = [
    ['Gmail Label', DW.DEFAULTS.LABEL, 'Label applied to acquisition correspondence'],
    ['Time Zone', DW.TZ, 'Date formatting and trigger timezone'],
    ['Save Attachments', true, 'Save supported DealWatch attachments to Drive'],
    ['Drive Folder Name', DW.DEFAULTS.ROOT_FOLDER, 'Root Drive folder'],
    ['High Priority Score', DW.DEFAULTS.HIGH_PRIORITY_SCORE, 'High-priority threshold'],
    ['Follow-up Days', DW.DEFAULTS.FOLLOW_UP_DAYS, 'Default follow-up interval'],
    ['Gmail Lookback Days', DW.DEFAULTS.GMAIL_LOOKBACK_DAYS, 'Initial Gmail lookback'],
    ['Max Threads Per Run', DW.DEFAULTS.MAX_THREADS_PER_RUN, 'Gmail processing limit'],
    ['Require Approval Before Reply', true, 'Never auto-send replies'],
    [
      'Owner-Operator Paragraph',
      'My intention is to become an owner-operator, working closely with the existing owner during an agreed transition period to ensure continuity for customers, employees and suppliers while accelerating future growth through operational improvements and AI-enabled service innovation.',
      'Inserted into appropriate draft replies'
    ]
  ];

  rows.forEach(row => {
    if (!existing.has(row[0])) sheet.appendRow(row);
  });
}

function getSettings_() {
  const sheet = getSheet_(DW.SHEETS.SETTINGS);
  const values = sheet.getDataRange().getValues();
  const map = {};

  values.forEach(row => {
    const key = String(row[0] || '').trim();
    if (key) map[key] = row[1];
  });

  return {
    gmailLabel: String(map['Gmail Label'] || DW.DEFAULTS.LABEL),
    timeZone: String(map['Time Zone'] || DW.TZ),
    saveAttachments: toBoolean_(map['Save Attachments'], DW.DEFAULTS.SAVE_ATTACHMENTS),
    driveFolderName: String(map['Drive Folder Name'] || DW.DEFAULTS.ROOT_FOLDER),
    highPriorityScore: Number(map['High Priority Score'] || DW.DEFAULTS.HIGH_PRIORITY_SCORE),
    followUpDays: Number(map['Follow-up Days'] || DW.DEFAULTS.FOLLOW_UP_DAYS),
    gmailLookbackDays: Number(map['Gmail Lookback Days'] || DW.DEFAULTS.GMAIL_LOOKBACK_DAYS),
    maxThreadsPerRun: Number(map['Max Threads Per Run'] || DW.DEFAULTS.MAX_THREADS_PER_RUN),
    requireApprovalBeforeReply: toBoolean_(map['Require Approval Before Reply'], true),
    ownerOperatorParagraph: String(map['Owner-Operator Paragraph'] || '')
  };
}

function ensureRootFolder_() {
  const name = getSettings_().driveFolderName;
  const folders = DriveApp.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(name);
}

function getOrCreateDealFolder_(root, company) {
  const safeName = sanitizeFilename_(company).slice(0, 120) || 'Unmatched';
  const folders = root.getFoldersByName(safeName);
  return folders.hasNext() ? folders.next() : root.createFolder(safeName);
}

function communicationExists_(messageId) {
  return valueExistsInSheet_(DW.SHEETS.COMMS, 'Gmail Message ID', messageId);
}

function draftExists_(messageId) {
  return valueExistsInSheet_(DW.SHEETS.DRAFTS, 'Gmail Message ID', messageId);
}

function dueDiligenceFileExists_(fileId) {
  const sheet = getSheet_(DW.SHEETS.DD);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return false;

  const header = headerMap_(values[0]);
  const notesCol = header['Notes'];
  if (notesCol === undefined) return false;

  return values.slice(1).some(row =>
    String(row[notesCol] || '').includes(fileId)
  );
}

function valueExistsInSheet_(sheetName, headerName, value) {
  const sheet = getSheet_(sheetName);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return false;

  const header = headerMap_(values[0]);
  const col = header[headerName];
  if (col === undefined) return false;

  return values.slice(1).some(row => String(row[col]) === String(value));
}

function findPipelineRowByCompanyOrRef_(company, ref) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) return null;

  const header = headerMap_(values[0]);
  const companyKey = normalizeCompany_(company);
  const refKey = normalize_(ref);

  for (let i = 1; i < values.length; i++) {
    const rowCompany = normalizeCompany_(
      valueByHeader_(values[i], header, 'Company / Opportunity')
    );
    const rowRef = normalize_(
      valueByHeader_(values[i], header, 'Listing Ref / URL')
    );

    if (companyKey && rowCompany === companyKey) return i + 1;
    if (refKey && rowRef.includes(refKey)) return i + 1;
  }

  return null;
}

function validateRequiredSheets_() {
  const ss = SpreadsheetApp.getActive();
  const missing = Object.values(DW.SHEETS)
    .filter(name => !ss.getSheetByName(name));

  if (missing.length) {
    throw new Error(`Missing required sheet tab(s): ${missing.join(', ')}`);
  }
}

function getSheet_(name) {
  const sheet = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sheet) throw new Error(`Required sheet not found: ${name}`);
  return sheet;
}

function ensureHeaderRow_(sheet, requiredHeaders) {
  const lastColumn = Math.max(sheet.getLastColumn(), 1);
  const existing = sheet
    .getRange(1, 1, 1, lastColumn)
    .getDisplayValues()[0]
    .map(value => String(value || '').trim());

  if (existing.every(value => !value)) {
    sheet.getRange(1, 1, 1, requiredHeaders.length).setValues([requiredHeaders]);
    sheet.setFrozenRows(1);
    return requiredHeaders;
  }

  const missing = requiredHeaders.filter(header => !existing.includes(header));
  if (missing.length) {
    sheet
      .getRange(1, existing.length + 1, 1, missing.length)
      .setValues([missing]);
  }

  return existing.concat(missing);
}

function headerMap_(headers) {
  const map = {};
  headers.forEach((header, index) => {
    map[String(header || '').trim()] = index;
  });
  return map;
}

function valueByHeader_(row, header, name) {
  return header[name] === undefined ? '' : String(row[header[name]] || '').trim();
}

function setByHeader_(row, headers, name, value) {
  const index = headers.indexOf(name);
  if (index >= 0) row[index] = value;
}

function getOrCreateLabel_(name) {
  return GmailApp.getUserLabelByName(name) || GmailApp.createLabel(name);
}

function isFromCurrentUser_(message) {
  const me = Session.getActiveUser().getEmail().toLowerCase();
  return extractEmails_(message.getFrom()).includes(me);
}

function extractEmails_(text) {
  return [...new Set(
    String(text || '')
      .toLowerCase()
      .match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g) || []
  )];
}

function extractSenderName_(from) {
  const name = String(from || '').replace(/<[^>]+>/g, '').replace(/["']/g, '').trim();
  if (!name || name.includes('@')) return '';
  return name.split(/\s+/)[0];
}

function summariseMessage_(body, classification) {
  const cleaned = cleanText_(body)
    .replace(/\s+/g, ' ')
    .slice(0, 700);

  return `[${classification.type}] ${cleaned}`;
}

function cleanText_(value) {
  return String(value || '').replace(/\u0000/g, '').trim();
}

function normalize_(value) {
  return cleanText_(value)
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9£€$%]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCompany_(value) {
  return normalize_(value)
    .replace(/\b(ltd|limited|plc|llp|inc|company|business|group|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeFilename_(value) {
  return cleanText_(value)
    .replace(/[\\/:*?"<>|#%{}~&]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeGmailQuery_(value) {
  return String(value || '').replace(/"/g, '');
}

function formatDateTime_(date) {
  return Utilities.formatDate(date, DW.TZ, 'dd MMM yyyy HH:mm');
}

function addDays_(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + Number(days || 0));
  return result;
}

function parseDate_(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return isNaN(date.getTime()) ? null : date;
}

function parsePercentage_(value) {
  const match = String(value || '').match(/(\d+(?:\.\d+)?)\s*%/);
  return match ? Number(match[1]) : 0;
}

function parseMoneyLike_(value) {
  const text = String(value || '').toLowerCase().replace(/,/g, '');
  const match = text.match(/(-?\d+(?:\.\d+)?)\s*(k|m|million|thousand)?/);
  if (!match) return 0;

  let amount = Number(match[1]);
  const unit = match[2] || '';

  if (unit === 'k' || unit === 'thousand') amount *= 1000;
  if (unit === 'm' || unit === 'million') amount *= 1000000;
  return amount;
}

function toBoolean_(value, fallback) {
  if (typeof value === 'boolean') return value;
  const text = String(value || '').toLowerCase();
  if (['true', 'yes', '1'].includes(text)) return true;
  if (['false', 'no', '0'].includes(text)) return false;
  return fallback;
}

function logSystemError_(err) {
  try {
    const sheet = getSheet_(DW.SHEETS.COMMS);
    const header = ensureHeaderRow_(sheet, [
      'Date / Time',
      'Direction',
      'Company / Opportunity',
      'Contact',
      'Subject',
      'Summary',
      'Gmail Message ID',
      'Gmail Thread ID',
      'Pipeline Ref',
      'Classification',
      'Attachment Links'
    ]);

    const row = new Array(header.length).fill('');
    setByHeader_(row, header, 'Date / Time', new Date());
    setByHeader_(row, header, 'Direction', 'System');
    setByHeader_(row, header, 'Subject', 'Automation error');
    setByHeader_(row, header, 'Summary', `${err.name || 'Error'}: ${err.message || err}`);
    setByHeader_(row, header, 'Classification', 'System error');
    sheet.appendRow(row);
  } catch (secondaryError) {
    console.error(secondaryError);
  }
}
