/**
 * MSP Deal Watch CRM V2 — 00_Config.gs
 * Modularised from the tested Version 2 source.
 */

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
    MAX_THREADS_PER_RUN: 100,
    SIGNATURE_NAME: 'Muhammad Imran'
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
