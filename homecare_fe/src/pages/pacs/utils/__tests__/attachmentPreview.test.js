import { describe, it, expect } from 'vitest';
import {
  PREVIEW_KIND,
  fileExtension,
  getPreviewKind,
  canPreviewInline,
  previewMimeType,
  resolveFileUrl,
  needsAuthHeader,
  withQueryToken,
  safeDownloadName,
  describeDocument,
  isSameAttachment,
} from '../attachmentPreview';

const API = 'https://api.home-care.vn';

describe('fileExtension', () => {
  it('lấy đuôi chữ thường, bỏ qua thư mục', () => {
    expect(fileExtension('Ket_Qua.PDF')).toBe('pdf');
    expect(fileExtension('a/b.c/phieu.docx')).toBe('docx');
    expect(fileExtension('C:\\x\\anh.JPEG')).toBe('jpeg');
  });
  it('không có đuôi / tệp ẩn / sai kiểu -> ""', () => {
    expect(fileExtension('README')).toBe('');
    expect(fileExtension('.env')).toBe('');
    expect(fileExtension('')).toBe('');
    expect(fileExtension(null)).toBe('');
    expect(fileExtension(42)).toBe('');
  });
});

describe('getPreviewKind', () => {
  it('theo đuôi tệp, phân biệt .doc và .docx', () => {
    expect(getPreviewKind({ fileName: '6.pdf' })).toBe(PREVIEW_KIND.PDF);
    expect(getPreviewKind({ fileName: 'ketqua.docx', fileType: 'word' })).toBe(PREVIEW_KIND.DOCX);
    expect(getPreviewKind({ fileName: 'cu.doc', fileType: 'word' })).toBe(PREVIEW_KIND.DOC);
    expect(getPreviewKind({ fileName: 'noisoi.MOV' })).toBe(PREVIEW_KIND.VIDEO);
    expect(getPreviewKind({ fileName: 'vetmo.bmp' })).toBe(PREVIEW_KIND.IMAGE);
  });
  it('đuôi lạ / thiếu đuôi -> dùng fileType máy chủ', () => {
    expect(getPreviewKind({ fileName: 'baocao', fileType: 'pdf' })).toBe(PREVIEW_KIND.PDF);
    expect(getPreviewKind({ fileName: 'x', fileType: 'WORD' })).toBe(PREVIEW_KIND.DOCX);
    expect(getPreviewKind({ fileName: 'x.bin', fileType: 'video' })).toBe(PREVIEW_KIND.VIDEO);
  });
  it('không xác định / đầu vào sai -> other', () => {
    expect(getPreviewKind({ fileName: 'a.zip', fileType: 'other' })).toBe(PREVIEW_KIND.OTHER);
    expect(getPreviewKind({})).toBe(PREVIEW_KIND.OTHER);
    expect(getPreviewKind(null)).toBe(PREVIEW_KIND.OTHER);
    expect(getPreviewKind('a.pdf')).toBe(PREVIEW_KIND.OTHER);
  });
});

describe('canPreviewInline / previewMimeType', () => {
  it('xem được PDF, DOCX, ảnh, video; không xem được DOC, khác', () => {
    expect([PREVIEW_KIND.PDF, PREVIEW_KIND.DOCX, PREVIEW_KIND.IMAGE, PREVIEW_KIND.VIDEO].every(canPreviewInline)).toBe(true);
    expect(canPreviewInline(PREVIEW_KIND.DOC)).toBe(false);
    expect(canPreviewInline(PREVIEW_KIND.OTHER)).toBe(false);
    expect(canPreviewInline(undefined)).toBe(false);
  });
  it('PDF/Word ép đúng MIME dù máy chủ trả octet-stream', () => {
    expect(previewMimeType(PREVIEW_KIND.PDF, 'application/octet-stream')).toBe('application/pdf');
    expect(previewMimeType(PREVIEW_KIND.DOCX, '')).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(previewMimeType(PREVIEW_KIND.DOC)).toBe('application/msword');
  });
  it('loại khác giữ MIME máy chủ, thiếu thì octet-stream', () => {
    expect(previewMimeType(PREVIEW_KIND.IMAGE, 'image/png')).toBe('image/png');
    expect(previewMimeType(PREVIEW_KIND.OTHER)).toBe('application/octet-stream');
  });
});

describe('resolveFileUrl', () => {
  it('ghép đường dẫn tương đối với API, không lặp dấu /', () => {
    expect(resolveFileUrl('/api/pacs/attachments/139/6.pdf', `${API}/`)).toBe(`${API}/api/pacs/attachments/139/6.pdf`);
    expect(resolveFileUrl('api/pacs/x.pdf', API)).toBe(`${API}/api/pacs/x.pdf`);
  });
  it('giữ nguyên URL tuyệt đối, blob:, data:', () => {
    expect(resolveFileUrl('https://minio.x/bucket/a.pdf', API)).toBe('https://minio.x/bucket/a.pdf');
    expect(resolveFileUrl('blob:http://localhost/abc', API)).toBe('blob:http://localhost/abc');
    expect(resolveFileUrl('data:application/pdf;base64,AA', API)).toBe('data:application/pdf;base64,AA');
  });
  it('rỗng / khoảng trắng / sai kiểu -> ""', () => {
    expect(resolveFileUrl('', API)).toBe('');
    expect(resolveFileUrl('   ', API)).toBe('');
    expect(resolveFileUrl(undefined, API)).toBe('');
    expect(resolveFileUrl(123, API)).toBe('');
  });
  it('thiếu apiEndpoint -> trả đường dẫn tương đối', () => {
    expect(resolveFileUrl('/api/a.pdf')).toBe('/api/a.pdf');
  });
});

describe('needsAuthHeader / withQueryToken', () => {
  it('chỉ gửi token tới chính máy chủ API', () => {
    expect(needsAuthHeader(`${API}/api/pacs/attachments/1/a.pdf`, API)).toBe(true);
    expect(needsAuthHeader('https://minio.home-care.vn/b/a.pdf', API)).toBe(false);
    expect(needsAuthHeader('blob:https://doctor.home-care.vn/x', API)).toBe(false);
  });
  it('URL tương đối / thiếu tham số -> không gửi token', () => {
    expect(needsAuthHeader('/api/a.pdf', API)).toBe(false);
    expect(needsAuthHeader('', API)).toBe(false);
    expect(needsAuthHeader(`${API}/a`, '')).toBe(false);
  });
  it('withQueryToken thêm token (đã mã hoá) đúng dấu ? / &', () => {
    const h = { Authorization: 'Bearer a+b/c' };
    expect(withQueryToken(`${API}/v.mp4`, h, API)).toBe(`${API}/v.mp4?token=a%2Bb%2Fc`);
    expect(withQueryToken(`${API}/v.mp4?x=1`, h, API)).toBe(`${API}/v.mp4?x=1&token=a%2Bb%2Fc`);
  });
  it('withQueryToken không đổi URL khi không có token hoặc khác máy chủ', () => {
    expect(withQueryToken(`${API}/v.mp4`, {}, API)).toBe(`${API}/v.mp4`);
    expect(withQueryToken('https://cdn.x/v.mp4', { Authorization: 'Bearer t' }, API)).toBe('https://cdn.x/v.mp4');
    expect(withQueryToken('', { Authorization: 'Bearer t' }, API)).toBe('');
    expect(withQueryToken(undefined, null, API)).toBe('');
  });
});

describe('safeDownloadName', () => {
  it('thay ký tự cấm bằng _, giữ tiếng Việt', () => {
    expect(safeDownloadName('Kết quả: CT/ngực?.pdf')).toBe('Kết quả_ CT_ngực_.pdf');
  });
  it('rỗng / null -> tên mặc định', () => {
    expect(safeDownloadName('')).toBe('tai-lieu');
    expect(safeDownloadName(null, 'bao-cao')).toBe('bao-cao');
    expect(safeDownloadName('   ')).toBe('tai-lieu');
  });
});

describe('describeDocument', () => {
  it('tệp đính kèm -> loại theo đuôi, nguồn attachment', () => {
    expect(describeDocument({ file: { fileName: '6.pdf', fileUrl: '/x' } })).toEqual({
      kind: PREVIEW_KIND.PDF,
      title: '6.pdf',
      fileName: '6.pdf',
      source: 'attachment',
    });
  });
  it('PDF nhúng DICOM -> tên tải xuống .pdf an toàn', () => {
    expect(describeDocument({ document: { kind: 'pdf', title: 'Phiếu/kết quả', bytes: new Uint8Array(1) } })).toEqual({
      kind: PREVIEW_KIND.PDF,
      title: 'Phiếu/kết quả',
      fileName: 'Phiếu_kết quả.pdf',
      source: 'dicom',
    });
  });
  it('SR nhúng DICOM -> kind sr, không có tệp tải xuống; thiếu tiêu đề dùng mặc định', () => {
    expect(describeDocument({ document: { kind: 'sr', items: [] } })).toEqual({
      kind: PREVIEW_KIND.SR,
      title: 'Báo cáo có cấu trúc (SR)',
      fileName: '',
      source: 'dicom',
    });
  });
  it('tệp thiếu tên -> tên mặc định', () => {
    expect(describeDocument({ file: { fileType: 'pdf' } }).fileName).toBe('tai-lieu');
  });
  it('đầu vào không hợp lệ -> null', () => {
    expect(describeDocument(null)).toBeNull();
    expect(describeDocument('a.pdf')).toBeNull();
    expect(describeDocument({})).toBeNull();
    expect(describeDocument({ document: { kind: 'xml' } })).toBeNull();
  });
});

describe('isSameAttachment', () => {
  it('so theo id khi cả hai có id', () => {
    expect(isSameAttachment({ id: 'a' }, { id: 'a' })).toBe(true);
    expect(isSameAttachment({ id: 'a' }, { id: 'b' })).toBe(false);
  });
  it('không có id -> so tham chiếu (không coi mọi tệp thiếu id là trùng nhau)', () => {
    const f = { fileName: 'x.pdf' };
    expect(isSameAttachment(f, f)).toBe(true);
    expect(isSameAttachment({ fileName: 'x.pdf' }, { fileName: 'x.pdf' })).toBe(false);
  });
  it('null / undefined không khớp gì', () => {
    expect(isSameAttachment(null, { id: 'a' })).toBe(false);
    expect(isSameAttachment(undefined, undefined)).toBe(false);
  });
});
