import { str, seqItem, seqItems, formatDicomDate, formatDicomTime, formatDicomDateTime } from './dicomTagUtils';

/**
 * Đọc đối tượng DICOM KHÔNG phải ảnh để bác sĩ xem trực tiếp trong viewer:
 *  - Encapsulated PDF (SOP 1.2.840.10008.5.1.4.1.1.104.1, tag 0042,0011)
 *  - Structured Report (SR): báo cáo liều chiếu xạ, đo đạc siêu âm, CAD...
 */

export const ENCAPSULATED_PDF_SOP = '1.2.840.10008.5.1.4.1.1.104.1';

// Giới hạn an toàn khi duyệt cây SR (file hỏng / lồng vô hạn không làm treo trình duyệt)
const SR_MAX_DEPTH = 16;
const SR_MAX_ITEMS = 3000;

const TAG = {
  contentSequence: 'x0040a730',
  conceptName: 'x0040a043',
  valueType: 'x0040a040',
  textValue: 'x0040a160',
  measuredValue: 'x0040a300',
  numericValue: 'x0040a30a',
  measurementUnits: 'x004008ea',
  conceptCode: 'x0040a168',
  dateTime: 'x0040a120',
  date: 'x0040a121',
  time: 'x0040a122',
  personName: 'x0040a123',
  uid: 'x0040a124',
  codeValue: 'x00080100',
  codeMeaning: 'x00080104',
  document: 'x00420011',
  documentMime: 'x00420012',
  documentTitle: 'x00420010',
};

const isPdfBytes = (bytes) =>
  bytes?.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF

/** Tên mã (Code Meaning), thiếu thì dùng Code Value */
export function codeLabel(codeDs) {
  return str(codeDs, TAG.codeMeaning) || str(codeDs, TAG.codeValue);
}

/** Đơn vị UCUM để hiển thị: '1' (không thứ nguyên) -> '' ; '{...}' (chú thích) -> Code Meaning */
export function unitLabel(unitDs) {
  if (!unitDs) return '';
  const code = str(unitDs, TAG.codeValue);
  if (code === '1') return '';
  if (!code || code.startsWith('{')) return str(unitDs, TAG.codeMeaning) || code;
  return code;
}

/** Giá trị hiển thị của 1 content item SR theo Value Type */
export function srItemValue(itemDs, valueType) {
  switch (valueType) {
    case 'TEXT':
      return str(itemDs, TAG.textValue);
    case 'NUM': {
      const mv = seqItem(itemDs, TAG.measuredValue);
      if (!mv) return '';
      const num = str(mv, TAG.numericValue);
      if (!num) return '';
      const unit = unitLabel(seqItem(mv, TAG.measurementUnits));
      return unit ? `${num} ${unit}` : num;
    }
    case 'CODE':
      return codeLabel(seqItem(itemDs, TAG.conceptCode));
    case 'DATETIME':
      return formatDicomDateTime(str(itemDs, TAG.dateTime));
    case 'DATE':
      return formatDicomDate(str(itemDs, TAG.date));
    case 'TIME':
      return formatDicomTime(str(itemDs, TAG.time));
    case 'PNAME':
      return str(itemDs, TAG.personName).replace(/\^+/g, ' ').trim();
    case 'UIDREF':
      return str(itemDs, TAG.uid);
    default:
      return '';
  }
}

/**
 * Duyệt cây nội dung SR thành danh sách phẳng có thụt lề.
 * @returns {{ title: string, items: Array<{ depth: number, type: string, name: string, value: string }>, truncated: boolean }}
 */
export function parseStructuredReport(ds) {
  const items = [];
  let truncated = false;

  const walk = (parent, depth) => {
    for (const itemDs of seqItems(parent, TAG.contentSequence)) {
      if (items.length >= SR_MAX_ITEMS) {
        truncated = true;
        return;
      }
      const type = str(itemDs, TAG.valueType).toUpperCase();
      const name = codeLabel(seqItem(itemDs, TAG.conceptName));
      const value = srItemValue(itemDs, type);
      // Bỏ dòng không có cả tên lẫn giá trị (IMAGE/COMPOSITE tham chiếu, item rỗng)
      if (name || value) items.push({ depth, type, name, value });
      if (depth + 1 < SR_MAX_DEPTH) walk(itemDs, depth + 1);
      else if (itemDs?.elements?.[TAG.contentSequence]) truncated = true;
    }
  };

  if (ds) walk(ds, 0);
  const title = codeLabel(seqItem(ds, TAG.conceptName)) || str(ds, 'x0008103e') || 'Báo cáo có cấu trúc (SR)';
  return { title, items, truncated };
}

/**
 * Trích tài liệu nhúng trong 1 file DICOM không có Pixel Data.
 * @param ds dataset dicom-parser (đã parse đầy đủ, không dừng trước tag 0042,0011)
 * @param {Uint8Array} byteArray bytes của cả file (để cắt nội dung PDF)
 * @returns {null | { kind: 'pdf', title: string, mimeType: string, bytes: Uint8Array }
 *                 | { kind: 'sr', title: string, items: Array, truncated: boolean }}
 */
export function extractDicomDocument(ds, byteArray) {
  if (!ds?.elements) return null;

  const docEl = ds.elements[TAG.document];
  if (docEl && docEl.length > 0 && byteArray && docEl.dataOffset + docEl.length <= byteArray.length) {
    // Copy (không dùng subarray) để không giữ cả buffer file trong bộ nhớ đệm
    const bytes = byteArray.slice(docEl.dataOffset, docEl.dataOffset + docEl.length);
    const mime = str(ds, TAG.documentMime).toLowerCase();
    const isPdf = mime === 'application/pdf' || str(ds, 'x00080016') === ENCAPSULATED_PDF_SOP || isPdfBytes(bytes);
    if (isPdf) {
      return {
        kind: 'pdf',
        title: str(ds, TAG.documentTitle) || str(ds, 'x0008103e') || 'Tài liệu PDF',
        mimeType: 'application/pdf',
        bytes,
      };
    }
  }

  const isSr = str(ds, 'x00080060').toUpperCase() === 'SR' || !!ds.elements[TAG.contentSequence];
  if (isSr) {
    const sr = parseStructuredReport(ds);
    if (sr.items.length) return { kind: 'sr', ...sr };
  }
  return null;
}
