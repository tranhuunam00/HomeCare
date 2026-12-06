import { describe, it, expect } from 'vitest';
import {
  str,
  seqItem,
  seqItems,
  formatDicomDate,
  formatDicomTime,
  formatDicomDateTime,
} from '../dicomTagUtils';

const fakeDs = (values = {}, elements = {}) => ({
  elements,
  string: (tag) => values[tag],
});

describe('str', () => {
  it('trả chuỗi đã trim', () => {
    expect(str(fakeDs({ x00100010: '  NGUYEN^VAN A  ' }), 'x00100010')).toBe('NGUYEN^VAN A');
  });
  it('tag thiếu / null -> chuỗi rỗng', () => {
    expect(str(fakeDs({}), 'x00100010')).toBe('');
    expect(str(fakeDs({ x00100010: null }), 'x00100010')).toBe('');
  });
  it('dataset null/undefined -> chuỗi rỗng', () => {
    expect(str(null, 'x00100010')).toBe('');
    expect(str(undefined, 'x00100010')).toBe('');
  });
  it('dataset ném lỗi khi đọc -> chuỗi rỗng (không làm hỏng viewer)', () => {
    const broken = { string: () => { throw new Error('bad VR'); } };
    expect(str(broken, 'x00100010')).toBe('');
  });
  it('giá trị số được chuyển thành chuỗi', () => {
    expect(str(fakeDs({ x00200013: 12 }), 'x00200013')).toBe('12');
  });
});

describe('seqItem / seqItems', () => {
  const a = fakeDs({ x1: 'a' });
  const b = fakeDs({ x1: 'b' });
  const ds = fakeDs({}, { x0040a730: { items: [{ dataSet: a }, {}, { dataSet: b }] } });

  it('seqItem lấy đúng item theo chỉ số', () => {
    expect(seqItem(ds, 'x0040a730')).toBe(a);
    expect(seqItem(ds, 'x0040a730', 2)).toBe(b);
  });
  it('seqItem: thiếu sequence / chỉ số vượt / item rỗng -> null', () => {
    expect(seqItem(ds, 'x00186011')).toBeNull();
    expect(seqItem(ds, 'x0040a730', 9)).toBeNull();
    expect(seqItem(ds, 'x0040a730', 1)).toBeNull();
    expect(seqItem(null, 'x0040a730')).toBeNull();
  });
  it('seqItems bỏ item không có dataset', () => {
    expect(seqItems(ds, 'x0040a730')).toEqual([a, b]);
  });
  it('seqItems: sequence thiếu / dataset null -> mảng rỗng', () => {
    expect(seqItems(ds, 'x00186011')).toEqual([]);
    expect(seqItems(null, 'x0040a730')).toEqual([]);
  });
});

describe('định dạng ngày giờ DICOM', () => {
  it('formatDicomDate: YYYYMMDD -> DD/MM/YYYY', () => {
    expect(formatDicomDate('20261111')).toBe('11/11/2026');
  });
  it('formatDicomDate: sai độ dài giữ nguyên, rỗng/undefined -> ""', () => {
    expect(formatDicomDate('2026')).toBe('2026');
    expect(formatDicomDate('')).toBe('');
    expect(formatDicomDate(undefined)).toBe('');
  });
  it('formatDicomTime: HHMMSS / HHMM / phần thập phân', () => {
    expect(formatDicomTime('162443')).toBe('16:24:43');
    expect(formatDicomTime('1624')).toBe('16:24');
    expect(formatDicomTime('162443.123456')).toBe('16:24:43');
  });
  it('formatDicomTime: quá ngắn giữ nguyên, rỗng -> ""', () => {
    expect(formatDicomTime('16')).toBe('16');
    expect(formatDicomTime(null)).toBe('');
  });
  it('formatDicomDateTime: đủ ngày giờ, có phần lẻ + múi giờ', () => {
    expect(formatDicomDateTime('20261111224104.000+0700')).toBe('11/11/2026 22:41:04');
    expect(formatDicomDateTime('202611112241')).toBe('11/11/2026 22:41');
  });
  it('formatDicomDateTime: chỉ có ngày / quá ngắn / rỗng', () => {
    expect(formatDicomDateTime('20261111')).toBe('11/11/2026');
    expect(formatDicomDateTime('2026')).toBe('2026');
    expect(formatDicomDateTime('')).toBe('');
    expect(formatDicomDateTime(undefined)).toBe('');
  });
});
