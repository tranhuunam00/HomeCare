import React from 'react';

/**
 * Hiển thị báo cáo DICOM SR (đã phẳng hoá bởi parseStructuredReport) dạng bảng thụt lề.
 * CONTAINER = tiêu đề nhóm; các dòng khác: Tên khái niệm | Giá trị.
 */
export default function PacsSrReportView({ report }) {
  const items = report?.items || [];
  if (!items.length) {
    return <div style={{ padding: 24, color: '#64748b', textAlign: 'center' }}>Báo cáo SR không có nội dung hiển thị.</div>;
  }

  return (
    <div style={{ padding: '12px 16px', fontSize: 13, color: '#0f172a' }}>
      {items.map((row, i) => {
        const isGroup = row.type === 'CONTAINER';
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              gap: 16,
              padding: isGroup ? '10px 0 4px' : '4px 0',
              paddingLeft: row.depth * 18,
              borderBottom: isGroup ? '1px solid #cbd5e1' : '1px solid #f1f5f9',
              fontWeight: isGroup ? 700 : 400,
              color: isGroup ? '#0A7B62' : undefined,
            }}
          >
            <span style={{ flex: isGroup ? 1 : '0 0 46%', color: isGroup ? undefined : '#475569', wordBreak: 'break-word' }}>
              {row.name || '—'}
            </span>
            {!isGroup && <span style={{ flex: 1, fontWeight: 600, wordBreak: 'break-word' }}>{row.value || '—'}</span>}
          </div>
        );
      })}
      {report.truncated && (
        <div style={{ marginTop: 12, color: '#b45309', fontSize: 12 }}>
          Báo cáo quá lớn — chỉ hiển thị {items.length} dòng đầu.
        </div>
      )}
    </div>
  );
}
