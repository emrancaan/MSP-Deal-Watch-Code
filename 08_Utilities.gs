/**
 * MSP Deal Watch CRM V2 — 08_Utilities.gs
 * Modularised from the tested Version 2 source.
 */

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

function summariseMessage_(body, classification) {
  const cleaned = cleanText_(body)
    .replace(/\s+/g, ' ')
    .slice(0, 700);

  return `[${classification.type}] ${cleaned}`;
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

function toBoolean_(value, fallback) {
  if (typeof value === 'boolean') return value;
  const text = String(value || '').toLowerCase();
  if (['true', 'yes', '1'].includes(text)) return true;
  if (['false', 'no', '0'].includes(text)) return false;
  return fallback;
}
