/** MSP Deal Watch CRM - Sprint 3 */

function riskBand_(score) {
  score = Number(score) || 0;
  return score >= 80 ? 'LOW' : score >= 60 ? 'MEDIUM' : 'HIGH';
}

function round2_(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function formatMoneyInteger_(value) {
  return Math.round(Number(value) || 0)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function getOrCreateDueDiligenceFolder_(deal, category) {
  const root = ensureRootFolder_();
  const dealFolder = getOrCreateDealFolder_(
    root,
    sanitizeFilename_(deal.reference || deal.company || 'Unmatched Opportunity')
  );
  const folderName = sanitizeFilename_(category || 'Other');
  const folders = dealFolder.getFoldersByName(folderName);
  return folders.hasNext() ? folders.next() : dealFolder.createFolder(folderName);
}

function saveAttachmentToFolder_(attachment, folder, messageId, attachmentIndex) {
  const storedName = buildStoredAttachmentName_(
    attachment.getName() || 'attachment',
    messageId,
    attachmentIndex
  );
  const existing = folder.getFilesByName(storedName);
  return existing.hasNext()
    ? existing.next()
    : folder.createFile(attachment.copyBlob().setName(storedName));
}

function buildStoredAttachmentName_(originalName, messageId, attachmentIndex) {
  const safeName = sanitizeFilename_(originalName) || 'attachment';
  const extensionIndex = safeName.lastIndexOf('.');
  const hasExtension = extensionIndex > 0 && extensionIndex < safeName.length - 1;
  const baseName = hasExtension ? safeName.slice(0, extensionIndex) : safeName;
  const extension = hasExtension ? safeName.slice(extensionIndex) : '';
  const safeMessageId = sanitizeFilename_(messageId || 'unknown-message');
  const suffix = ` - ${safeMessageId}-${Number(attachmentIndex || 0) + 1}`;
  return `${baseName.slice(0, Math.max(1, 180 - suffix.length - extension.length))}${suffix}${extension}`;
}
