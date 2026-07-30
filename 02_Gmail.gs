/**
 * MSP Deal Watch CRM V2 — 02_Gmail.gs
 * Gmail synchronisation, message classification, matching,
 * and controlled Sprint 1 broker-opportunity ingestion.
 */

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
  let opportunityCreatedCount = 0;
  let opportunityUpdatedCount = 0;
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

      const direction = isFromCurrentUser_(message)
        ? 'Outgoing'
        : 'Incoming';

      const subject = cleanText_(message.getSubject());
      const plainBody = cleanText_(message.getPlainBody()).slice(0, 12000);
      const sender = cleanText_(message.getFrom());
      const recipients = cleanText_(
        [message.getTo(), message.getCc()]
          .filter(Boolean)
          .join(', ')
      );

      /*
       * Sprint 1 broker ingestion:
       * Runs only for incoming messages that appear to describe an
       * acquisition opportunity. It first attempts to match an existing
       * pipeline row. If no strong match exists, it parses and creates
       * a new opportunity.
       */
      let ingestion = null;

      if (
        direction === 'Incoming' &&
        isLikelyOpportunityEmail_(subject, plainBody)
      ) {
        try {
          ingestion = ingestOpportunityEmail_(message);

          if (ingestion.created) opportunityCreatedCount += 1;
          if (ingestion.updated) opportunityUpdatedCount += 1;
        } catch (error) {
          logBrokerIngestionError_(message, error);
        }
      }

      const match = ingestion && ingestion.deal
        ? matchFromIngestionResult_(ingestion)
        : matchMessageToOpportunity_(
            subject,
            plainBody,
            sender,
            recipients
          );

      const classification = classifyMessage_(
        subject,
        plainBody,
        message
      );

      const savedFiles = cfg.saveAttachments
        ? saveSupportedAttachments_(message, match, cfg)
        : [];

      attachmentCount += savedFiles.length;
      messageCount += 1;

      logCommunication_({
        timestamp: message.getDate(),
        direction,
        company: match.company || '',
        contact: direction === 'Incoming'
          ? sender
          : recipients,
        subject,
        summary: summariseMessage_(
          plainBody,
          classification
        ),
        messageId,
        threadId: thread.getId(),
        pipelineRef: match.ref || '',
        classification: ingestion
          ? buildIngestionClassification_(
              classification,
              ingestion
            )
          : classification.type,
        attachmentLinks: savedFiles
          .map(file => file.url)
          .join('\n')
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
        logDueDiligenceDocument_(
          match,
          file,
          message.getDate(),
          classification
        );
      });

      if (
        direction === 'Incoming' &&
        cfg.requireApprovalBeforeReply &&
        classification.requiresReply
      ) {
        createDraftQueueItem_(
          match,
          message,
          classification
        );
      }

      newestMessageMs = Math.max(
        newestMessageMs,
        messageMs
      );
    });
  });

  props.setProperty(
    'DW_LAST_GMAIL_SYNC_MS',
    String(newestMessageMs)
  );

  return {
    threads: threads.length,
    messages: messageCount,
    attachments: attachmentCount,
    opportunitiesCreated: opportunityCreatedCount,
    opportunitiesUpdated: opportunityUpdatedCount,
    label: label.getName()
  };
}

function matchFromIngestionResult_(ingestion) {
  if (!ingestion || !ingestion.deal) return {};

  let row = ingestion.row || null;

  if (!row && ingestion.duplicate && ingestion.duplicate.row) {
    row = ingestion.duplicate.row;
  }

  if (!row) {
    row = findPipelineRowByCompanyOrRef_(
      ingestion.deal.company,
      ingestion.deal.reference
    );
  }

  return {
    row: row || null,
    company: ingestion.deal.company || '',
    ref:
      ingestion.deal.reference ||
      ingestion.deal.listingUrl ||
      ''
  };
}

function buildIngestionClassification_(classification, ingestion) {
  const parts = [classification.type];

  if (ingestion.created) {
    parts.push('New opportunity created');
  } else if (ingestion.updated) {
    parts.push('Existing opportunity updated');
  } else if (ingestion.duplicate) {
    parts.push('Potential duplicate');
  }

  if (
    ingestion.deal &&
    ingestion.deal.parserName
  ) {
    parts.push(
      `Parser: ${ingestion.deal.parserName}`
    );
  }

  return parts.join(' | ');
}

function logBrokerIngestionError_(message, error) {
  logCommunication_({
    timestamp: new Date(),
    direction: 'System',
    company: '',
    contact: message.getFrom(),
    subject: 'Broker opportunity ingestion error',
    summary:
      `${error.name || 'Error'}: ` +
      `${error.message || error}`,
    messageId: message.getId(),
    threadId: message.getThread().getId(),
    pipelineRef: '',
    classification: 'Broker ingestion error',
    attachmentLinks: ''
  });
}

function classifyMessage_(subject, body, message) {
  const text = `${subject}\n${body}`.toLowerCase();

  const attachments = message.getAttachments({
    includeInlineImages: false,
    includeAttachments: true
  });

  const hasPdf = attachments.some(
    attachment =>
      attachment.getContentType() ===
      'application/pdf'
  );

  const hasDocument = attachments.some(
    attachment =>
      DW.SUPPORTED_ATTACHMENT_TYPES.includes(
        attachment.getContentType()
      )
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
      patterns: [
        /\bnda\b/,
        /non[- ]disclosure/,
        /confidentiality agreement/
      ]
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
      patterns: [
        /thank you for your interest/,
        /further information/,
        /your enquiry/
      ]
    }
  ];

  for (const rule of rules) {
    if (
      rule.patterns.some(
        pattern => pattern.test(text)
      )
    ) {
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
      status:
        'Document received — review required',
      requiresReply: true,
      hasDocument: true
    };
  }

  return {
    type: 'General correspondence',
    status:
      'Reply received — review required',
    requiresReply: true,
    hasDocument
  };
}

function matchMessageToOpportunity_(
  subject,
  body,
  sender,
  recipients
) {
  const sheet = getSheet_(DW.SHEETS.PIPELINE);
  const values =
    sheet.getDataRange().getDisplayValues();

  if (values.length < 2) return {};

  const header = headerMap_(values[0]);
  const text = normalize_(
    `${subject} ${body} ${sender} ${recipients}`
  );

  let best = null;

  for (let i = 1; i < values.length; i++) {
    const row = values[i];

    const company = valueByHeader_(
      row,
      header,
      'Company / Opportunity'
    );

    const broker = valueByHeader_(
      row,
      header,
      'Broker / Contact'
    );

    const ref = valueByHeader_(
      row,
      header,
      'Listing Ref / URL'
    );

    let score = 0;

    const companyKey = normalize_(company);
    const brokerKey = normalize_(broker);
    const refKey = normalize_(ref);

    if (
      companyKey.length >= 5 &&
      text.includes(companyKey)
    ) {
      score += 8;
    }

    if (
      brokerKey.length >= 5 &&
      text.includes(brokerKey)
    ) {
      score += 4;
    }

    const refTokens = refKey
      .split(' ')
      .filter(
        token =>
          token.length >= 5 &&
          /\d/.test(token)
      );

    if (
      refTokens.some(
        token => text.includes(token)
      )
    ) {
      score += 10;
    }

    if (!best || score > best.score) {
      best = {
        score,
        row: i + 1,
        company,
        ref
      };
    }
  }

  if (best && best.score >= 4) {
    return best;
  }

  const contactMatch =
    matchViaContacts_(sender, recipients);

  return contactMatch || {};
}

function matchViaContacts_(sender, recipients) {
  const sheet = getSheet_(DW.SHEETS.CONTACTS);
  const values =
    sheet.getDataRange().getDisplayValues();

  if (values.length < 2) return null;

  const header = headerMap_(values[0]);
  const messageEmails =
    extractEmails_(`${sender},${recipients}`);

  for (let i = 1; i < values.length; i++) {
    const email = valueByHeader_(
      values[i],
      header,
      'Email'
    ).toLowerCase();

    if (
      !email ||
      !messageEmails.includes(email)
    ) {
      continue;
    }

    const company = valueByHeader_(
      values[i],
      header,
      'Company'
    );

    const ref = valueByHeader_(
      values[i],
      header,
      'Deal Pipeline Row / Ref'
    );

    const pipelineRow =
      findPipelineRowByCompanyOrRef_(
        company,
        ref
      );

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

function getOrCreateLabel_(name) {
  return (
    GmailApp.getUserLabelByName(name) ||
    GmailApp.createLabel(name)
  );
}

function isFromCurrentUser_(message) {
  const me = Session
    .getActiveUser()
    .getEmail()
    .toLowerCase();

  return extractEmails_(
    message.getFrom()
  ).includes(me);
}

function extractEmails_(text) {
  return [
    ...new Set(
      String(text || '')
        .toLowerCase()
        .match(
          /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/g
        ) || []
    )
  ];
}

function extractSenderName_(from) {
  const name = String(from || '')
    .replace(/<[^>]+>/g, '')
    .replace(/["']/g, '')
    .trim();

  if (!name || name.includes('@')) return '';

  return name.split(/\s+/)[0];
}

function escapeGmailQuery_(value) {
  return String(value || '').replace(/"/g, '');
}
