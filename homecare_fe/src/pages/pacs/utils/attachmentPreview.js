/**
 * Quy tắc xem trước tệp đính kèm ca bệnh (PDF, Word, ảnh, video) trong PACS viewer.
 * Thuần logic -> dùng chung cho dải Series (icon) và popup xem tài liệu.
 */

export const PREVIEW_KIND = Object.freeze({
  PDF: 'pdf',
  DOCX: 'docx',
  DOC: 'doc', // Word 97-2003 nhị phân: trình duyệt không dựng được -> chỉ tải xuống
  IMAGE: 'image',
  VIDEO: 'video',
  SR: 'sr', // DICOM Structured Report (nội dung đã đọc sẵn, không cần tải tệp)
  OTHER: 'other',
});

const EXT_KIND = {
  pdf: PREVIEW_KIND.PDF,
  docx: PREVIEW_KIND.DOCX,
  doc: PREVIEW_KIND.DOC,
  png: PREVIEW_KIND.IMAGE,
  jpg: PREVIEW_KIND.IMAGE,
  jpeg: PREVIEW_KIND.IMAGE,
  webp: PREVIEW_KIND.IMAGE,
  bmp: PREVIEW_KIND.IMAGE,
  mp4: PREVIEW_KIND.VIDEO,
  mov: PREVIEW_KIND.VIDEO,
  avi: PREVIEW_KIND.VIDEO,
  webm: PREVIEW_KIND.VIDEO,
};

const TYPE_KIND = {
  pdf: PREVIEW_KIND.PDF,
  word: PREVIEW_KIND.DOCX,
  image: PREVIEW_KIND.IMAGE,
  video: PREVIEW_KIND.VIDEO,
};

const MIME = {
  [PREVIEW_KIND.PDF]: 'application/pdf',
  [PREVIEW_KIND.DOCX]: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  [PREVIEW_KIND.DOC]: 'application/msword',
};

/** Đuôi tệp (chữ thường, không dấu chấm); không có -> '' */
export function fileExtension(fileName) {
  if (typeof fileName !== 'string') return '';
  const base = fileName.split(/[\\/]/).pop() || '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : '';
}

/**
 * Loại xem trước của 1 tệp đính kèm. Đuôi tệp được ưu tiên (phân biệt .doc / .docx),
 * thiếu đuôi thì dùng fileType máy chủ trả về.
 */
export function getPreviewKind(file) {
  if (!file || typeof file !== 'object') return PREVIEW_KIND.OTHER;
  const byExt = EXT_KIND[fileExtension(file.fileName)];
  if (byExt) return byExt;
  return TYPE_KIND[String(file.fileType || '').toLowerCase()] || PREVIEW_KIND.OTHER;
}

/** Trình duyệt có dựng được nội dung trong popup không */
export function canPreviewInline(kind) {
  return [PREVIEW_KIND.PDF, PREVIEW_KIND.DOCX, PREVIEW_KIND.IMAGE, PREVIEW_KIND.VIDEO].includes(kind);
}

/**
 * MIME để gói Blob: PDF/Word phải đúng kiểu thì iframe mới hiển thị inline
 * (máy chủ / MinIO đôi khi trả application/octet-stream). Loại khác giữ kiểu máy chủ.
 */
export function previewMimeType(kind, serverType = '') {
  return MIME[kind] || serverType || 'application/octet-stream';
}

/** URL tuyệt đối của tệp: giữ nguyên http(s)/blob:/data:, đường dẫn tương đối ghép với API */
export function resolveFileUrl(fileUrl, apiEndpoint = '') {
  if (typeof fileUrl !== 'string' || !fileUrl.trim()) return '';
  const url = fileUrl.trim();
  if (/^(https?:|blob:|data:)/i.test(url)) return url;
  const base = String(apiEndpoint || '').replace(/\/+$/, '');
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** Chỉ gửi JWT tới chính máy chủ API (không lộ token cho MinIO / tên miền khác) */
export function needsAuthHeader(url, apiEndpoint) {
  if (!url || !apiEndpoint || /^(blob:|data:)/i.test(url)) return false;
  try {
    return new URL(url).origin === new URL(apiEndpoint).origin;
  } catch {
    return false;
  }
}

/**
 * Thẻ <video> không gửi được header -> đính JWT vào query (máy chủ chấp nhận ?token=).
 * Chỉ áp dụng khi URL thuộc máy chủ API.
 */
export function withQueryToken(url, authHeaders, apiEndpoint) {
  const auth = authHeaders?.Authorization || authHeaders?.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!url || !token || !needsAuthHeader(url, apiEndpoint)) return url || '';
  return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
}

/** Tên tệp an toàn để tải xuống (bỏ ký tự cấm trên Windows / macOS) */
export function safeDownloadName(name, fallback = 'tai-lieu') {
  const cleaned = Array.from(String(name || ''))
    .map((ch) => (ch.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(ch) ? '_' : ch))
    .join('')
    .replace(/_+/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || fallback;
}

/**
 * Chuẩn hoá thứ cần mở trong popup:
 *  - { file }: tệp đính kèm ca bệnh (PDF / Word / ảnh / video)
 *  - { document }: tài liệu nhúng trong DICOM (decodeInfo.document: PDF hoặc SR)
 * @returns {null | { kind: string, title: string, fileName: string, source: 'attachment' | 'dicom' }}
 */
export function describeDocument(target) {
  if (!target || typeof target !== 'object') return null;
  const doc = target.document;
  if (doc && (doc.kind === 'pdf' || doc.kind === 'sr')) {
    const title = doc.title || (doc.kind === 'pdf' ? 'Tài liệu PDF' : 'Báo cáo có cấu trúc (SR)');
    return {
      kind: doc.kind === 'pdf' ? PREVIEW_KIND.PDF : PREVIEW_KIND.SR,
      title,
      fileName: doc.kind === 'pdf' ? `${safeDownloadName(title)}.pdf` : '',
      source: 'dicom',
    };
  }
  const file = target.file;
  if (file && typeof file === 'object') {
    const fileName = file.fileName || 'tai-lieu';
    return { kind: getPreviewKind(file), title: fileName, fileName: safeDownloadName(fileName), source: 'attachment' };
  }
  return null;
}

/** Cùng 1 tệp đính kèm? (so id nếu có, không thì so tham chiếu) — null không khớp gì */
export function isSameAttachment(a, b) {
  if (!a || !b) return false;
  if (a.id !== undefined && a.id !== null && b.id !== undefined && b.id !== null) return a.id === b.id;
  return a === b;
}
