/**
 * MSP Deal Watch CRM V2 — 05_Drive.gs
 * Modularised from the tested Version 2 source.
 */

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

function sanitizeFilename_(value) {
  return cleanText_(value)
    .replace(/[\\/:*?"<>|#%{}~&]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}
