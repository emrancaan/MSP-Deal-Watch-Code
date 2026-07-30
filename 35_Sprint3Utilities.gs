/** MSP Deal Watch CRM — Sprint 3 */
function riskBand_(s){s=+s||0;return s>=80?'LOW':s>=60?'MEDIUM':'HIGH';}
function round2_(v){return Math.round((+v||0)*100)/100;}
function formatMoneyInteger_(v){return Math.round(+v||0).toString().replace(/\B(?=(\d{3})+(?!\d))/g,',');}
function getOrCreateDueDiligenceFolder_(d,c){const r=ensureRootFolder_(),f=getOrCreateDealFolder_(r,sanitizeFilename_(d.reference||d.company||'Unmatched Opportunity')),n=sanitizeFilename_(c||'Other'),x=f.getFoldersByName(n);return x.hasNext()?x.next():f.createFolder(n);}
function saveAttachmentToFolder_(a,f){const n=sanitizeFilename_(a.getName()||'attachment'),x=f.getFilesByName(n);return x.hasNext()?x.next():f.createFile(a.copyBlob().setName(n));}
