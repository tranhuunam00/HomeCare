/**
 * Tiện ích đọc tag DICOM dùng chung (dataset của dicom-parser).
 * Không phụ thuộc module xử lý ảnh -> dùng được cho cả ảnh, SR và PDF nhúng.
 */

/** Chuỗi đã trim của 1 tag; tag thiếu / dataset rỗng / lỗi đọc -> '' */
export const str = (ds, tag) => {
  try {
    const v = ds?.string(tag);
    return v === undefined || v === null ? '' : String(v).trim();
  } catch {
    return '';
  }
};

/** Dataset của item thứ `index` trong 1 sequence (Functional Groups, US Regions, SR Content...) */
export const seqItem = (ds, tag, index = 0) => ds?.elements?.[tag]?.items?.[index]?.dataSet || null;

/** Mọi dataset item của 1 sequence (bỏ item rỗng) */
export const seqItems = (ds, tag) => (ds?.elements?.[tag]?.items || []).map((it) => it?.dataSet).filter(Boolean);

/** YYYYMMDD -> DD/MM/YYYY; giá trị khác giữ nguyên */
export const formatDicomDate = (raw) =>
  raw && raw.length === 8 ? `${raw.slice(6, 8)}/${raw.slice(4, 6)}/${raw.slice(0, 4)}` : raw || '';

/** HHMMSS(.ffffff) -> HH:MM(:SS); giá trị khác giữ nguyên */
export const formatDicomTime = (raw) =>
  raw && raw.length >= 4 ? `${raw.slice(0, 2)}:${raw.slice(2, 4)}${raw.length >= 6 ? ':' + raw.slice(4, 6) : ''}` : raw || '';

/** YYYYMMDDHHMMSS(.ffffff&ZZXX) -> DD/MM/YYYY HH:MM:SS */
export const formatDicomDateTime = (raw) => {
  if (!raw) return '';
  if (raw.length < 8) return raw;
  const date = formatDicomDate(raw.slice(0, 8));
  const time = raw.length >= 12 ? formatDicomTime(raw.slice(8, 14)) : '';
  return time ? `${date} ${time}` : date;
};
