import {
  PlusCircleOutlined,
  FileSearchOutlined,
  ReadOutlined,
  CheckCircleOutlined,
  PrinterOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";

import { Button, Grid } from "antd";
import CustomSteps from "../../components/CustomSteps/CustomSteps";
import {
  PATIENT_DIAGNOSE_COLOR,
  PATIENT_DIAGNOSE_STATUS_NAME,
} from "../../constant/app";
import { useGlobalAuth } from "../../contexts/AuthContext";
import { useState } from "react";
import ConsultationSelectModal from "./components/ConsultationSelectModal/ConsultationSelectModal";
import ActionButton from "../formver2/component/ActionButton/ActionButton";
import usePatientDiagnoseStatus from "../../hooks/usePatientDiagnoseStatus";
import useConfirmAction from "../../hooks/useConfirmAction";
import ConfirmActionModal from "../../components/ConfirmActionModal/ConfirmActionModal";

const FormVer3GroupProcessPatientDiagnoise = ({
  patientDiagnose,
  setPatientDiagnose,
  onStatusChange,
  onClose,
  onOpenReading,
}) => {
  const {
    id,
    status,
    id_doctor_in_processing,
    id_consulting_doctor,
    id_receive_doctor,
  } = patientDiagnose;

  const { doctor, setPreviewOpen } = useGlobalAuth();
  const { transitionStatus, reopenForEditing } = usePatientDiagnoseStatus();
  const { confirmState, openConfirm } = useConfirmAction();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  return (
    <div>
      <div
        data-formver3-action-bar
        style={{
          position: "fixed",
          zIndex: isMobile ? 100 : 3,
          display: "flex",
          flexDirection: "row",
          flexWrap: isMobile ? "wrap" : "nowrap",
          justifyContent: isMobile ? "center" : "flex-start",
          background: "#ffffff",
          gap: 6,
          width: isMobile ? "100%" : "41vw",
          left: isMobile ? 0 : undefined,
          right: isMobile ? 0 : undefined,
          bottom: 0,
          boxSizing: "border-box",
          borderTop: "1px solid #e2e8f0",
          boxShadow: "0 -2px 8px rgba(0,0,0,0.05)",
          padding: isMobile ? "6px 8px" : "4px 8px",
          alignItems: "center",
        }}
      >
        {status == PATIENT_DIAGNOSE_STATUS_NAME.CONSULTATION &&
          doctor?.id == patientDiagnose.id_receive_doctor && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="red"
                icon={<WarningOutlined />}
                onClick={() =>
                  openConfirm({
                    title: "Xác nhận hủy hội chẩn",
                    message: "Bạn có chắc chắn muốn hủy hội chẩn?\n\nNếu Hủy, ca sẽ được trả về trạng thái MỚI.",
                    onConfirm: () =>
                      transitionStatus({
                        patientDiagnoseId: id,
                        newStatus: PATIENT_DIAGNOSE_STATUS_NAME.NEW,
                        successMessage: "Thao tác thành công",
                        localSetState: setPatientDiagnose,
                        onStatusChange,
                      }),
                  })
                }
              >
                Hủy hội chẩn
              </ActionButton>
            </div>
          )}

        {status == PATIENT_DIAGNOSE_STATUS_NAME.CONSULTATION &&
          doctor?.id == patientDiagnose.id_consulting_doctor && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="red"
                icon={<WarningOutlined />}
                onClick={() =>
                  openConfirm({
                    title: "Xác nhận từ chối hội chẩn",
                    message: "Bạn có chắc chắn muốn từ chối hội chẩn?\n\nNếu từ chối, ca sẽ rollback về trạng thái ĐANG ĐỌC của Bác sĩ chính.",
                    onConfirm: () =>
                      transitionStatus({
                        patientDiagnoseId: id,
                        newStatus: PATIENT_DIAGNOSE_STATUS_NAME.IN_PROCESSING,
                        successMessage: "Từ chối hội chẩn thành công",
                        localSetState: setPatientDiagnose,
                        onStatusChange,
                        additionalPayload: { is_consultation_reject: true },
                      }),
                  })
                }
              >
                Từ chối hội chẩn
              </ActionButton>
            </div>
          )}

        {status == PATIENT_DIAGNOSE_STATUS_NAME.CONSULTATION &&
          (doctor?.id == patientDiagnose.id_receive_doctor ||
            doctor?.id == patientDiagnose.id_consulting_doctor) && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="amber"
                icon={<ReadOutlined />}
                onClick={() =>
                  openConfirm({
                    title: "Xác nhận nhận đọc",
                    message: "Bạn có chắc chắn muốn nhận đọc?\n\nNếu Nhận đọc, ca sẽ được chuyển sang trạng thái ĐANG XỬ LÝ.",
                    onConfirm: () =>
                      transitionStatus({
                        patientDiagnoseId: id,
                        newStatus: PATIENT_DIAGNOSE_STATUS_NAME.IN_PROCESSING,
                        successMessage: "Thao tác thành công",
                        localSetState: setPatientDiagnose,
                        onStatusChange,
                      }),
                  })
                }
              >
                Nhận đọc
              </ActionButton>
            </div>
          )}

        {status == PATIENT_DIAGNOSE_STATUS_NAME.IN_PROCESSING &&
          (id_doctor_in_processing == doctor?.id ||
            patientDiagnose.id_receive_doctor == doctor?.id) && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="red"
                icon={<WarningOutlined />}
                onClick={() => {
                  const newStatus = id_consulting_doctor
                    ? PATIENT_DIAGNOSE_STATUS_NAME.CONSULTATION
                    : PATIENT_DIAGNOSE_STATUS_NAME.NEW;
                  openConfirm({
                    title: "Xác nhận hủy đọc",
                    message: `Bạn có chắc chắn muốn hủy đọc?\n\nNếu Hủy đọc, ca sẽ được trả về trạng thái ${id_consulting_doctor ? "HỘI CHẨN" : "MỚI"}.`,
                    onConfirm: () =>
                      transitionStatus({
                        patientDiagnoseId: id,
                        newStatus,
                        successMessage: "Thao tác thành công",
                        localSetState: setPatientDiagnose,
                        onStatusChange,
                      }),
                  });
                }}
              >
                Hủy đọc
              </ActionButton>
            </div>
          )}

        {status == PATIENT_DIAGNOSE_STATUS_NAME.READ_DONE &&
          (id_doctor_in_processing == doctor?.id ||
            id_consulting_doctor == doctor?.id ||
            id_receive_doctor == doctor?.id) && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="green"
                icon={<CheckCircleOutlined />}
                onClick={() =>
                  transitionStatus({
                    patientDiagnoseId: id,
                    newStatus: PATIENT_DIAGNOSE_STATUS_NAME.WAIT_VERIFY,
                    successMessage: "Thao tác thành công",
                    localSetState: setPatientDiagnose,
                    onStatusChange,
                  })
                }
              >
                Nhận duyệt
              </ActionButton>
            </div>
          )}

        {(status == PATIENT_DIAGNOSE_STATUS_NAME.READ_DONE ||
          status == PATIENT_DIAGNOSE_STATUS_NAME.WAIT_VERIFY) &&
          (patientDiagnose.id_verify_doctor == doctor?.id ||
            patientDiagnose.id_receive_doctor == doctor?.id) && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="green"
                icon={<CheckCircleOutlined />}
                onClick={() =>
                  transitionStatus({
                    patientDiagnoseId: id,
                    newStatus: PATIENT_DIAGNOSE_STATUS_NAME.VERIFIED,
                    successMessage: "Thao tác thành công",
                    localSetState: setPatientDiagnose,
                    onStatusChange,
                  })
                }
              >
                Duyệt
              </ActionButton>
            </div>
          )}

        <div style={{ margin: 0 }}>
          {status === PATIENT_DIAGNOSE_STATUS_NAME.VERIFIED && (
            <ActionButton
              color="teal"
              icon={<PrinterOutlined />}
              onClick={async () => {
                onOpenReading();
                setPreviewOpen(true);
              }}
            >
              In
            </ActionButton>
          )}
        </div>

        {status !== PATIENT_DIAGNOSE_STATUS_NAME.NEW && (
          <div style={{ margin: 0 }}>
            <ActionButton
              color="cyan"
              icon={<FileSearchOutlined />}
              onClick={async () => {
                onOpenReading();
                setPreviewOpen(true);
              }}
            >
              Xem trước
            </ActionButton>
          </div>
        )}

        {(status === PATIENT_DIAGNOSE_STATUS_NAME.VERIFIED ||
          status === PATIENT_DIAGNOSE_STATUS_NAME.WAIT_VERIFY) &&
          (id_doctor_in_processing === doctor?.id ||
            id_receive_doctor === doctor?.id ||
            patientDiagnose.id_verify_doctor === doctor?.id) && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="red"
                icon={<WarningOutlined />}
                onClick={() =>
                  openConfirm({
                    title: "Xác nhận hủy duyệt",
                    message: "Bạn có chắc chắn muốn hủy kết quả đã duyệt?\n\nNếu hủy, ca sẽ được trả về trạng thái Đọc Xong.",
                    onConfirm: () =>
                      transitionStatus({
                        patientDiagnoseId: id,
                        newStatus: PATIENT_DIAGNOSE_STATUS_NAME.READ_DONE,
                        successMessage: "Thao tác thành công",
                        localSetState: setPatientDiagnose,
                        onStatusChange,
                      }),
                  })
                }
              >
                Hủy duyệt
              </ActionButton>
            </div>
          )}

        {status === PATIENT_DIAGNOSE_STATUS_NAME.WAIT_VERIFY &&
          (id_receive_doctor === doctor?.id ||
            patientDiagnose.id_verify_doctor === doctor?.id) && (
            <div style={{ margin: 0 }}>
              <ActionButton
                color="orange"
                icon={<WarningOutlined />}
                onClick={() =>
                  openConfirm({
                    title: "Xác nhận từ chối duyệt",
                    message: "Bạn có chắc chắn muốn từ chối duyệt và trả ca này về trạng thái Đang đọc để chỉnh sửa?",
                    onConfirm: () =>
                      transitionStatus({
                        patientDiagnoseId: id,
                        newStatus: PATIENT_DIAGNOSE_STATUS_NAME.IN_PROCESSING,
                        successMessage: "Thao tác thành công",
                        localSetState: setPatientDiagnose,
                        onStatusChange,
                      }),
                  })
                }
              >
                Yêu cầu sửa
              </ActionButton>
            </div>
          )}

        {(status === PATIENT_DIAGNOSE_STATUS_NAME.IN_PROCESSING ||
          status === PATIENT_DIAGNOSE_STATUS_NAME.READ_DONE) && (
          <div style={{ margin: 0 }}>
            <ActionButton
              color="blue"
              icon={<ReadOutlined />}
              onClick={async () => {
                // Ca ĐỌC XONG -> kéo về ĐANG ĐỌC trước khi mở form sửa
                const ok = await reopenForEditing({
                  patientDiagnoseId: id,
                  currentStatus: status,
                  localSetState: setPatientDiagnose,
                  onStatusChange,
                });
                if (ok) onOpenReading(true);
              }}
            >
              Sửa đọc
            </ActionButton>
          </div>
        )}



        <div style={{ margin: 0 }}>
          <ActionButton
            color="blue"
            icon={<WarningOutlined />}
            onClick={() => {
              onClose();
            }}
          >
            Exit
          </ActionButton>
        </div>
      </div>
      <ConfirmActionModal {...confirmState} />
    </div>
  );
};

export default FormVer3GroupProcessPatientDiagnoise;
