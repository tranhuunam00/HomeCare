import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Button, Spin, Alert } from 'antd';
import { DownloadOutlined, ExportOutlined } from '@ant-design/icons';
import PacsSrReportView from './PacsSrReportView';
import {
  PREVIEW_KIND,
  describeDocument,
  previewMimeType,
  resolveFileUrl,
  needsAuthHeader,
  withQueryToken,
} from '../utils/attachmentPreview';

const KIND_LABEL = {
  [PREVIEW_KIND.PDF]: 'PDF',
  [PREVIEW_KIND.DOCX]: 'Word',
  [PREVIEW_KIND.DOC]: 'Word 97-2003',
  [PREVIEW_KIND.IMAGE]: 'Ảnh',
  [PREVIEW_KIND.VIDEO]: 'Video',
  [PREVIEW_KIND.SR]: 'DICOM SR',
  [PREVIEW_KIND.OTHER]: 'Tệp',
};

const IDLE = { status: 'idle', objectUrl: '', error: '' };

/**
 * Popup xem tài liệu ngay trong PACS viewer:
 *  - Tệp đính kèm ca bệnh: PDF (trình xem của trình duyệt), Word .docx (dựng HTML), ảnh, video
 *  - Tài liệu nhúng trong DICOM: PDF (Encapsulated PDF), báo cáo SR
 * Tệp tải qua fetch kèm JWT (không đặt token lên URL), giải phóng blob khi đóng.
 */
export default function PacsDocumentModal({ open, target, onClose, apiEndpoint, getAuthHeaders }) {
  const info = useMemo(() => describeDocument(target), [target]);
  const [state, setState] = useState(IDLE);
  const docxRef = useRef(null);
  const authRef = useRef(getAuthHeaders);
  authRef.current = getAuthHeaders;

  const kind = info?.kind;
  const remoteUrl = target?.file ? resolveFileUrl(target.file.fileUrl, apiEndpoint) : '';

  useEffect(() => {
    if (!open || !info || kind === PREVIEW_KIND.SR || kind === PREVIEW_KIND.VIDEO) {
      setState(kind === PREVIEW_KIND.SR || kind === PREVIEW_KIND.VIDEO ? { ...IDLE, status: 'ready' } : IDLE);
      return undefined;
    }

    let cancelled = false;
    let objectUrl = '';
    let docxHost = null;
    const ctrl = new AbortController();
    setState({ ...IDLE, status: 'loading' });

    (async () => {
      try {
        let blob;
        const embeddedBytes = target?.document?.bytes;
        if (embeddedBytes) {
          blob = new Blob([embeddedBytes], { type: 'application/pdf' });
        } else {
          if (!remoteUrl) throw new Error('Tệp không có đường dẫn tải');
          const headers = needsAuthHeader(remoteUrl, apiEndpoint) ? authRef.current?.() || {} : {};
          const res = await fetch(remoteUrl, { headers, signal: ctrl.signal });
          if (!res.ok) throw new Error(`Máy chủ trả lỗi ${res.status}`);
          const raw = await res.blob();
          blob = new Blob([raw], { type: previewMimeType(kind, raw.type) });
        }
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);

        if (kind === PREVIEW_KIND.DOCX) {
          const { renderAsync } = await import('docx-preview');
          // Khung dựng nằm trong portal của Modal -> lấy sau khi tải xong (chắc chắn đã gắn vào DOM)
          docxHost = docxRef.current;
          if (cancelled) return;
          if (!docxHost) throw new Error('Không tìm thấy khung hiển thị tài liệu');
          docxHost.innerHTML = '';
          await renderAsync(blob, docxHost, undefined, {
            inWrapper: true,
            ignoreLastRenderedPageBreak: true,
            breakPages: true,
            useBase64URL: true,
          });
        }
        if (!cancelled) setState({ status: 'ready', objectUrl, error: '' });
      } catch (err) {
        if (cancelled || err?.name === 'AbortError') return;
        const msg =
          kind === PREVIEW_KIND.DOCX && objectUrl
            ? 'Không dựng được tài liệu Word (tệp hỏng hoặc không phải .docx). Hãy tải xuống để mở bằng Word.'
            : `Không tải được tệp: ${err?.message || err}`;
        setState({ status: 'error', objectUrl, error: msg });
      }
    })();

    return () => {
      cancelled = true;
      ctrl.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      if (docxHost) docxHost.innerHTML = '';
    };
  }, [open, info, kind, target, remoteUrl, apiEndpoint]);

  if (!info) return null;

  const videoUrl = kind === PREVIEW_KIND.VIDEO ? withQueryToken(remoteUrl, authRef.current?.() || {}, apiEndpoint) : '';
  const downloadUrl = state.objectUrl || videoUrl;
  const loading = state.status === 'loading';

  const footer = [
    (kind === PREVIEW_KIND.PDF || kind === PREVIEW_KIND.IMAGE) && state.objectUrl ? (
      <Button key="tab" icon={<ExportOutlined />} onClick={() => window.open(state.objectUrl, '_blank', 'noopener')}>
        Mở tab mới
      </Button>
    ) : null,
    downloadUrl && info.fileName ? (
      <a key="dl" href={downloadUrl} download={info.fileName} style={{ marginInlineStart: 8 }}>
        <Button icon={<DownloadOutlined />}>Tải xuống</Button>
      </a>
    ) : null,
    <Button key="close" type="primary" onClick={onClose} style={{ marginInlineStart: 8, background: '#0A7B62' }}>
      Đóng
    </Button>,
  ].filter(Boolean);

  const frameStyle = { width: '100%', height: '100%', border: 'none', display: 'block' };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={footer}
      width="92vw"
      style={{ top: 20, maxWidth: 1400 }}
      destroyOnClose
      title={
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#fff',
              background: '#0A7B62',
              borderRadius: 4,
              padding: '1px 6px',
              flexShrink: 0,
            }}
          >
            {KIND_LABEL[kind] || 'Tệp'}
          </span>
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{info.title}</span>
        </span>
      }
      styles={{ body: { padding: 0, height: '78vh', position: 'relative', overflow: 'hidden', background: '#e2e8f0' } }}
    >
      {loading && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
          <Spin tip="Đang mở tài liệu..." size="large">
            <div style={{ width: 160, height: 80 }} />
          </Spin>
        </div>
      )}

      {state.status === 'error' && (
        <div style={{ padding: 24 }}>
          <Alert type="error" showIcon message="Không mở được tài liệu" description={state.error} />
        </div>
      )}

      {kind === PREVIEW_KIND.SR && (
        <div style={{ height: '100%', overflowY: 'auto', background: '#fff' }}>
          <PacsSrReportView report={target?.document} />
        </div>
      )}

      {kind === PREVIEW_KIND.PDF && state.status === 'ready' && (
        <iframe src={state.objectUrl} title={info.title} style={{ ...frameStyle, background: '#fff' }} />
      )}

      {kind === PREVIEW_KIND.IMAGE && state.status === 'ready' && (
        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
          <img src={state.objectUrl} alt={info.title} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
        </div>
      )}

      {kind === PREVIEW_KIND.VIDEO && (
        <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
          <video src={videoUrl} controls style={{ maxWidth: '100%', maxHeight: '100%' }} />
        </div>
      )}

      {/* Word .docx: luôn gắn khung để docx-preview dựng vào (ẩn khi lỗi) */}
      {kind === PREVIEW_KIND.DOCX && (
        <div
          ref={docxRef}
          style={{ height: '100%', overflow: 'auto', display: state.status === 'error' ? 'none' : 'block' }}
        />
      )}

      {(kind === PREVIEW_KIND.DOC || kind === PREVIEW_KIND.OTHER) && state.status === 'ready' && (
        <div style={{ padding: 32, textAlign: 'center', color: '#334155' }}>
          {kind === PREVIEW_KIND.DOC
            ? 'Định dạng Word 97-2003 (.doc) không xem trực tiếp được trên trình duyệt. Bấm "Tải xuống" để mở bằng Word.'
            : 'Định dạng này chưa hỗ trợ xem trước. Bấm "Tải xuống" để mở tệp.'}
        </div>
      )}
    </Modal>
  );
}
