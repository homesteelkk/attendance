/**
 * DriveService.gs
 * จัดเก็บไฟล์แนบใบลา/ใบรับรองแพทย์ใน Google Drive แบบ Private
 * โครงสร้างโฟลเดอร์: <DRIVE_FOLDER_ID>/YYYY/MM/ (เช่น 2026/11/)
 * เก็บเฉพาะ file_id ลง Google Sheets และไม่แชร์แบบ Anyone with the link
 */

const ALLOWED_ATTACHMENT_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024; // 3 MB

function getOrCreateSubFolder(parent, name) {
  const parentId = parent.getId();
  const cacheKey = 'drv_sub_' + parentId + '_' + name;
  const cache = CacheService.getScriptCache();
  const cachedId = cache.get(cacheKey);
  if (cachedId) {
    try {
      const f = DriveApp.getFolderById(cachedId);
      if (!f.isTrashed()) return f;
    } catch (_) {}
  }
  const iter = parent.getFoldersByName(name);
  const folder = iter.hasNext() ? iter.next() : parent.createFolder(name);
  try { cache.put(cacheKey, folder.getId(), 3600); } catch (_) {}
  return folder;
}

function getOrCreateYearMonthFolder(yearMonth) {
  const cfg = getAppConfig();
  if (!cfg.DRIVE_FOLDER_ID) {
    throw new Error('ระบบยังไม่ได้ตั้งค่า DRIVE_FOLDER_ID กรุณาแจ้งผู้ดูแลระบบครับ');
  }
  const parts = String(yearMonth || '').split('-');
  const year = parts[0] || Utilities.formatDate(new Date(), TIMEZONE, 'yyyy');
  const month = parts[1] || Utilities.formatDate(new Date(), TIMEZONE, 'MM');

  const root = DriveApp.getFolderById(cfg.DRIVE_FOLDER_ID);
  const yearFolder = getOrCreateSubFolder(root, year);
  return getOrCreateSubFolder(yearFolder, month);
}

function saveAttachmentToDrive(base64Data, fileName, mimeType, yearMonth) {
  if (!base64Data) return '';
  const mime = String(mimeType || 'image/jpeg').toLowerCase();
  if (ALLOWED_ATTACHMENT_MIME.indexOf(mime) === -1) {
    throw new Error('รองรับเฉพาะไฟล์รูปภาพ (JPG, PNG) เท่านั้นครับ');
  }
  const cleanBase64 = base64Data.indexOf(',') !== -1 ? base64Data.split(',')[1] : base64Data;
  const bytes = Utilities.base64Decode(cleanBase64);
  if (bytes.length > MAX_ATTACHMENT_BYTES) {
    throw new Error('ไฟล์แนบมีขนาดใหญ่เกินไป (เกิน 3 MB) รบกวนลองถ่ายรูปใหม่อีกครั้งนะครับ');
  }

  const blob = Utilities.newBlob(bytes, mime, fileName);
  const file = getOrCreateYearMonthFolder(yearMonth).createFile(blob);
  return file.getId();
}

function isFileInFolderTree(file, rootFolderId, maxDepth) {
  if (!rootFolderId) return false;
  const queue = [];
  const visited = {};
  try {
    const parents = file.getParents();
    while (parents.hasNext()) {
      queue.push({ folder: parents.next(), depth: 1 });
    }
  } catch (_) {
    return false;
  }
  const limit = maxDepth || 6;
  while (queue.length > 0) {
    const cur = queue.shift();
    const pid = cur.folder.getId();
    if (pid === rootFolderId) return true;
    if (visited[pid] || cur.depth >= limit) continue;
    visited[pid] = true;
    try {
      const grandParents = cur.folder.getParents();
      while (grandParents.hasNext()) {
        queue.push({ folder: grandParents.next(), depth: cur.depth + 1 });
      }
    } catch (_) {}
  }
  return false;
}

function isAttachmentReferencedInLeave(fileId) {
  try {
    const { rows } = repoReadAll(SHEETS.LEAVE);
    return rows.some(r => String(r.attachment_file_id || '').trim() === fileId);
  } catch (_) {
    return false;
  }
}

function getAttachmentDataUrl(fileId) {
  const id = String(fileId || '').trim();
  if (!id) return '';

  const cfg = getAppConfig();
  let authorized = isAttachmentReferencedInLeave(id);
  let file = null;
  if (!authorized) {
    try {
      file = DriveApp.getFileById(id);
      authorized = isFileInFolderTree(file, String(cfg.DRIVE_FOLDER_ID || '').trim(), 6);
    } catch (_) {
      authorized = false;
    }
  }
  if (!authorized) {
    throw new Error('ไม่มีสิทธิ์เข้าถึงไฟล์แนบนี้ครับ');
  }
  if (!file) {
    file = DriveApp.getFileById(id);
  }
  const blob = file.getBlob();
  return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
}
