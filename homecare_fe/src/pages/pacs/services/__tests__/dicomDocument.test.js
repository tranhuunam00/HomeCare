import { describe, it, expect } from 'vitest';
import * as dicomParser from 'dicom-parser';
import {
  ENCAPSULATED_PDF_SOP,
  codeLabel,
  unitLabel,
  srItemValue,
  parseStructuredReport,
  extractDicomDocument,
} from '../dicomDocument';
import { decodeDicom } from '../dicomImageCore';

/* ---------- Dựng file DICOM Explicit VR Little Endian tối giản (có Sequence) ---------- */
const enc = new TextEncoder();
const LONG_VR = ['OB', 'OW', 'SQ', 'UN', 'UT'];

function concat(arrs) {
  const out = new Uint8Array(arrs.reduce((s, a) => s + a.length, 0));
  let o = 0;
  for (const a of arrs) {
    out.set(a, o);
    o += a.length;
  }
  return out;
}

function el(tag, vr, value) {
  let data;
  // ArrayBuffer.isView: TextEncoder trong jsdom trả Uint8Array khác realm -> instanceof sai
  if (ArrayBuffer.isView(value)) data = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  else {
    let s = String(value);
    if (s.length % 2) s += vr === 'UI' ? '\0' : ' ';
    data = enc.encode(s);
  }
  if (data.length % 2) data = concat([data, new Uint8Array(1)]);
  const long = LONG_VR.includes(vr);
  const head = new Uint8Array(long ? 12 : 8);
  const dv = new DataView(head.buffer);
  dv.setUint16(0, parseInt(tag.slice(0, 4), 16), true);
  dv.setUint16(2, parseInt(tag.slice(4), 16), true);
  head[4] = vr.charCodeAt(0);
  head[5] = vr.charCodeAt(1);
  if (long) dv.setUint32(8, data.length, true);
  else dv.setUint16(6, data.length, true);
  return concat([head, data]);
}

/** Item của Sequence: mảng [tag, vr, value] (value của SQ là mảng item lồng nhau) */
function body(elements) {
  return concat(
    [...elements]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([tag, vr, value]) => (vr === 'SQ' ? sq(tag, value) : el(tag, vr, value)))
  );
}

function sq(tag, items) {
  const encoded = items.map((it) => {
    const content = body(it);
    const h = new Uint8Array(8);
    const dv = new DataView(h.buffer);
    dv.setUint16(0, 0xfffe, true);
    dv.setUint16(2, 0xe000, true);
    dv.setUint32(4, content.length, true);
    return concat([h, content]);
  });
  return el(tag, 'SQ', concat(encoded));
}

function makeFile(elements) {
  const meta = concat([el('00020001', 'OB', new Uint8Array([0, 1])), el('00020010', 'UI', '1.2.840.10008.1.2.1')]);
  const gl = new Uint8Array(4);
  new DataView(gl.buffer).setUint32(0, meta.length, true);
  return concat([new Uint8Array(128), enc.encode('DICM'), el('00020000', 'UL', gl), meta, body(elements)]);
}

const parse = (bytes) => dicomParser.parseDicom(bytes);

/* ---------- Khối dựng SR ---------- */
const code = (value, meaning) => [
  ['00080100', 'SH', value],
  ['00080104', 'LO', meaning],
];
const concept = (meaning) => ['0040a043', 'SQ', [code('X', meaning)]];
const textItem = (name, text) => [['0040a040', 'CS', 'TEXT'], concept(name), ['0040a160', 'UT', text]];
const numItem = (name, num, unit) => [
  ['0040a040', 'CS', 'NUM'],
  concept(name),
  ['0040a300', 'SQ', [[['0040a30a', 'DS', num], ...(unit ? [['004008ea', 'SQ', [code(unit, unit)]]] : [])]]],
];
const container = (name, children) => [['0040a040', 'CS', 'CONTAINER'], concept(name), ['0040a730', 'SQ', children]];

const DOSE_SR = [
  ['00080016', 'UI', '1.2.840.10008.5.1.4.1.1.88.67'],
  ['00080060', 'CS', 'SR'],
  ['0008103e', 'LO', 'Radiation Dose Information'],
  ['0040a040', 'CS', 'CONTAINER'],
  concept('X-Ray Radiation Dose Report'),
  [
    '0040a730',
    'SQ',
    [
      textItem('Device Observer Manufacturer', 'SIEMENS'),
      container('Irradiation Event X-Ray Data', [numItem('KVP', '74.5', 'kV'), numItem('Exposure Time', '4.3', 'ms')]),
    ],
  ],
];

const pdfBytes = enc.encode('%PDF-1.4\n%%EOF\n');

/* ======================= Test ======================= */

describe('codeLabel / unitLabel', () => {
  const ds = (values) => ({ elements: {}, string: (t) => values[t] });

  it('codeLabel ưu tiên Code Meaning, thiếu thì Code Value, không có gì -> ""', () => {
    expect(codeLabel(ds({ x00080100: '113507', x00080104: 'Dose RP' }))).toBe('Dose RP');
    expect(codeLabel(ds({ x00080100: '113507' }))).toBe('113507');
    expect(codeLabel(null)).toBe('');
  });

  it('unitLabel: mã UCUM, không thứ nguyên "1" -> "", chú thích {..} -> Code Meaning, null -> ""', () => {
    expect(unitLabel(ds({ x00080100: 'mGy', x00080104: 'milligray' }))).toBe('mGy');
    expect(unitLabel(ds({ x00080100: '1', x00080104: 'no units' }))).toBe('');
    expect(unitLabel(ds({ x00080100: '{ratio}', x00080104: 'ratio' }))).toBe('ratio');
    expect(unitLabel(ds({ x00080104: 'mm' }))).toBe('mm');
    expect(unitLabel(null)).toBe('');
  });
});

describe('srItemValue theo Value Type', () => {
  const item = (els) => parse(makeFile(els));

  it('TEXT, CODE, PNAME, UIDREF', () => {
    expect(srItemValue(item([['0040a160', 'UT', 'Gan binh thuong']]), 'TEXT')).toBe('Gan binh thuong');
    expect(srItemValue(item([['0040a168', 'SQ', [code('113', 'Diagnostic Intent')]]]), 'CODE')).toBe('Diagnostic Intent');
    expect(srItemValue(item([['0040a123', 'PN', 'Huynh^Van^Tin']]), 'PNAME')).toBe('Huynh Van Tin');
    expect(srItemValue(item([['0040a124', 'UI', '1.2.3.4']]), 'UIDREF')).toBe('1.2.3.4');
  });

  it('NUM: số + đơn vị; thiếu đơn vị chỉ có số; thiếu Measured Value / số rỗng -> ""', () => {
    expect(srItemValue(item(numItem('KVP', '74.5', 'kV')), 'NUM')).toBe('74.5 kV');
    expect(srItemValue(item(numItem('Frames', '1')), 'NUM')).toBe('1');
    expect(srItemValue(item([['0040a040', 'CS', 'NUM']]), 'NUM')).toBe('');
    expect(srItemValue(item([['0040a300', 'SQ', [[['004008ea', 'SQ', [code('kV', 'kV')]]]]]]), 'NUM')).toBe('');
  });

  it('DATETIME / DATE / TIME được định dạng dễ đọc', () => {
    expect(srItemValue(item([['0040a120', 'DT', '20261111224104']]), 'DATETIME')).toBe('11/11/2026 22:41:04');
    expect(srItemValue(item([['0040a121', 'DA', '20261111']]), 'DATE')).toBe('11/11/2026');
    expect(srItemValue(item([['0040a122', 'TM', '224104']]), 'TIME')).toBe('22:41:04');
  });

  it('CONTAINER / loại lạ / undefined -> ""', () => {
    const ds = item([['0040a160', 'UT', 'x']]);
    expect(srItemValue(ds, 'CONTAINER')).toBe('');
    expect(srItemValue(ds, 'IMAGE')).toBe('');
    expect(srItemValue(ds, undefined)).toBe('');
  });
});

describe('parseStructuredReport', () => {
  it('phẳng hoá cây nội dung với độ sâu đúng, tiêu đề lấy từ Concept Name gốc', () => {
    const sr = parseStructuredReport(parse(makeFile(DOSE_SR)));
    expect(sr.title).toBe('X-Ray Radiation Dose Report');
    expect(sr.truncated).toBe(false);
    expect(sr.items).toEqual([
      { depth: 0, type: 'TEXT', name: 'Device Observer Manufacturer', value: 'SIEMENS' },
      { depth: 0, type: 'CONTAINER', name: 'Irradiation Event X-Ray Data', value: '' },
      { depth: 1, type: 'NUM', name: 'KVP', value: '74.5 kV' },
      { depth: 1, type: 'NUM', name: 'Exposure Time', value: '4.3 ms' },
    ]);
  });

  it('bỏ item không có cả tên lẫn giá trị (tham chiếu ảnh)', () => {
    const els = [['0040a730', 'SQ', [[['0040a040', 'CS', 'IMAGE']], textItem('Finding', 'OK')]]];
    expect(parseStructuredReport(parse(makeFile(els))).items).toEqual([
      { depth: 0, type: 'TEXT', name: 'Finding', value: 'OK' },
    ]);
  });

  it('thiếu Concept Name gốc -> dùng Series Description, thiếu cả hai -> tiêu đề mặc định', () => {
    const withSeries = [['0008103e', 'LO', 'Dose Info'], ['0040a730', 'SQ', [textItem('A', 'b')]]];
    expect(parseStructuredReport(parse(makeFile(withSeries))).title).toBe('Dose Info');
    expect(parseStructuredReport(parse(makeFile([['0040a730', 'SQ', [textItem('A', 'b')]]]))).title).toBe(
      'Báo cáo có cấu trúc (SR)'
    );
  });

  it('dataset null -> không có dòng nào, không lỗi', () => {
    expect(parseStructuredReport(null)).toEqual({ title: 'Báo cáo có cấu trúc (SR)', items: [], truncated: false });
  });

  it('cây lồng quá sâu -> dừng ở giới hạn và đánh dấu truncated', () => {
    let node = textItem('Leaf', 'x');
    for (let i = 0; i < 20; i++) node = container(`Level ${19 - i}`, [node]);
    const sr = parseStructuredReport(parse(makeFile([['0040a730', 'SQ', [node]]])));
    expect(sr.truncated).toBe(true);
    expect(Math.max(...sr.items.map((r) => r.depth))).toBe(15);
  });

  it('quá nhiều dòng -> cắt ở 3000 và đánh dấu truncated', () => {
    const item = (i) => ({ dataSet: { elements: {}, string: (t) => (t === 'x0040a040' ? 'TEXT' : t === 'x0040a160' ? `v${i}` : undefined) } });
    const ds = { elements: { x0040a730: { items: Array.from({ length: 3005 }, (_, i) => item(i)) } }, string: () => undefined };
    const sr = parseStructuredReport(ds);
    expect(sr.items).toHaveLength(3000);
    expect(sr.truncated).toBe(true);
  });
});

describe('extractDicomDocument', () => {
  it('Encapsulated PDF (MIME application/pdf): trả đúng bytes, là bản sao độc lập', () => {
    const bytes = makeFile([
      ['00080016', 'UI', ENCAPSULATED_PDF_SOP],
      ['00080060', 'CS', 'DOC'],
      ['00420010', 'ST', 'Phieu ket qua'],
      ['00420011', 'OB', pdfBytes],
      ['00420012', 'LO', 'application/pdf'],
    ]);
    const doc = extractDicomDocument(parse(bytes), bytes);
    expect(doc.kind).toBe('pdf');
    expect(doc.title).toBe('Phieu ket qua');
    expect(doc.mimeType).toBe('application/pdf');
    expect(new TextDecoder().decode(doc.bytes).startsWith('%PDF-1.4')).toBe(true);
    expect(doc.bytes.buffer).not.toBe(bytes.buffer);
  });

  it('nhận PDF qua chữ ký %PDF khi thiếu MIME/SOP; tiêu đề lấy Series Description', () => {
    const bytes = makeFile([['0008103e', 'LO', 'Ket qua'], ['00420011', 'OB', pdfBytes]]);
    const doc = extractDicomDocument(parse(bytes), bytes);
    expect(doc.kind).toBe('pdf');
    expect(doc.title).toBe('Ket qua');
  });

  it('tài liệu nhúng không phải PDF (CDA XML) và không có SR -> null', () => {
    const bytes = makeFile([['00420011', 'OB', enc.encode('<xml/>')], ['00420012', 'LO', 'text/xml']]);
    expect(extractDicomDocument(parse(bytes), bytes)).toBeNull();
  });

  it('thiếu byteArray hoặc offset vượt kích thước -> không cắt PDF (null)', () => {
    const bytes = makeFile([['00420011', 'OB', pdfBytes], ['00420012', 'LO', 'application/pdf']]);
    const ds = parse(bytes);
    expect(extractDicomDocument(ds, null)).toBeNull();
    expect(extractDicomDocument(ds, bytes.slice(0, 40))).toBeNull();
  });

  it('SR có nội dung -> kind sr kèm danh sách dòng', () => {
    const bytes = makeFile(DOSE_SR);
    const doc = extractDicomDocument(parse(bytes), bytes);
    expect(doc.kind).toBe('sr');
    expect(doc.title).toBe('X-Ray Radiation Dose Report');
    expect(doc.items).toHaveLength(4);
  });

  it('SR rỗng / file không phải tài liệu / dataset null -> null', () => {
    const emptySr = makeFile([['00080060', 'CS', 'SR']]);
    expect(extractDicomDocument(parse(emptySr), emptySr)).toBeNull();
    const plain = makeFile([['00080060', 'CS', 'OT']]);
    expect(extractDicomDocument(parse(plain), plain)).toBeNull();
    expect(extractDicomDocument(null, plain)).toBeNull();
    expect(extractDicomDocument({}, plain)).toBeNull();
  });
});

describe('decodeDicom với file không có Pixel Data', () => {
  it('SR: decodeInfo.ok = false nhưng kèm document để mở popup', async () => {
    const r = await decodeDicom(makeFile(DOSE_SR).buffer);
    expect(r.rawPixels).toBeNull();
    expect(r.decodeInfo.ok).toBe(false);
    expect(r.decodeInfo.reason).toMatch(/SR/);
    expect(r.decodeInfo.document.kind).toBe('sr');
    expect(r.meta.modality).toBe('SR');
  });

  it('PDF nhúng: decodeInfo.document.kind = pdf', async () => {
    const r = await decodeDicom(makeFile([['00420011', 'OB', pdfBytes], ['00420012', 'LO', 'application/pdf']]).buffer);
    expect(r.decodeInfo.ok).toBe(false);
    expect(r.decodeInfo.reason).toMatch(/PDF/);
    expect(r.decodeInfo.document.kind).toBe('pdf');
  });

  it('không ảnh, không tài liệu -> giữ thông báo cũ, không có document', async () => {
    const r = await decodeDicom(makeFile([['00080060', 'CS', 'OT']]).buffer);
    expect(r.decodeInfo.ok).toBe(false);
    expect(r.decodeInfo.reason).toMatch(/Pixel Data/);
    expect(r.decodeInfo.document).toBeUndefined();
  });
});
