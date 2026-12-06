import React from "react";
import { Button, Empty, Pagination, Spin } from "antd";
import { PictureOutlined } from "@ant-design/icons";
import dayjs from "dayjs";

// Worklist dạng thẻ cho màn hình hẹp (điện thoại / app mobile).
// Chỉ đổi cách hiển thị: dùng lại render của các cột trong usePatientDiagnoseColumns (trạng thái, hành động,
// phân hệ, người đọc) và cùng handler chọn ca / mở PACS như bảng desktop.
const PatientDiagnoseMobileList = ({
  data,
  allColumns,
  page,
  limit,
  total,
  loading = false,
  selectedId,
  onPageChange,
  onSelect,
  onOpenPacs,
}) => {
  const col = (key) => allColumns.find((c) => c.key === key);
  const renderCol = (key, record, index) => {
    const c = col(key);
    if (!c) return null;
    const value = c.dataIndex ? record[c.dataIndex] : undefined;
    return c.render ? c.render(value, record, index) : value;
  };

  return (
    <Spin spinning={loading}>
      {!data?.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có ca nào" />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {data.map((record, index) => {
            const isSelected = selectedId === record.id;
            const service = renderCol("id_template_service", record, index);
            const meta = [record.birth_year, record.gender, service].filter(Boolean).join(" · ");
            return (
              <div
                key={record.id}
                onClick={() => onSelect(record)}
                style={{
                  border: `1px solid ${isSelected ? "#3b82f6" : "#e2e8f0"}`,
                  background: isSelected ? "#eff6ff" : "#fff",
                  borderRadius: 10,
                  padding: "8px 10px",
                  cursor: "pointer",
                  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b", flexShrink: 0 }}>
                    #{record.id}
                  </span>
                  <div style={{ flexShrink: 0 }}>{renderCol("status", record, index)}</div>
                  <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", flexShrink: 0 }}>
                    {renderCol("action", record, index) || (
                      <Button
                        type="text"
                        size="small"
                        icon={<PictureOutlined />}
                        style={{ color: "#0284c7" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenPacs(record);
                        }}
                      />
                    )}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "#0f172a",
                    marginTop: 4,
                    wordBreak: "break-word",
                  }}
                >
                  {record.name || "--"}
                </div>

                {meta && <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>{meta}</div>}

                {record.Indication && (
                  <div
                    style={{
                      fontSize: 12,
                      color: "#334155",
                      marginTop: 4,
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    <span style={{ color: "#94a3b8" }}>Lâm sàng: </span>
                    {record.Indication}
                  </div>
                )}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 8,
                    marginTop: 6,
                    fontSize: 11,
                    color: "#64748b",
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 }}>
                    {renderCol("processingDoctor", record, index)}
                  </span>
                  <span style={{ flexShrink: 0 }}>
                    {record.createdAt ? dayjs(record.createdAt).format("DD/MM/YYYY HH:mm") : ""}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "center", marginTop: 12 }}>
        <Pagination
          size="small"
          current={page}
          pageSize={limit}
          total={total}
          showSizeChanger
          onChange={onPageChange}
        />
      </div>
    </Spin>
  );
};

export default PatientDiagnoseMobileList;
