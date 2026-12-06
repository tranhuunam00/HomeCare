import React, { useEffect, useState } from "react";
import { Button, Tooltip, Modal, Select } from "antd";
import {
  ReloadOutlined,
  SaveOutlined,
  EditOutlined,
  CheckCircleOutlined,
  EyeOutlined,
  ExportOutlined,
  PrinterOutlined,
  LogoutOutlined,
  GatewayOutlined,
  TranslationOutlined,
  SignatureOutlined,
  DeleteRowOutlined,
  DeleteOutlined,
  DotNetOutlined,
  FileDoneOutlined,
  FileWordOutlined,
} from "@ant-design/icons";
import styles from "./FormActionBar.module.scss";
import { useNavigate } from "react-router-dom";
import { useGlobalAuth } from "../../../contexts/AuthContext";
import {
  getUsablePackageCodes,
  hasProOrBusiness,
} from "../../../constant/permission";
import { PATIENT_DIAGNOSE_STATUS_CODE, USER_ROLE } from "../../../constant/app";
import { toast } from "react-toastify";
import { APPROVAL_STATUS } from "../../../components/ApprovalStatusTag";
import { LANGUAGE_OPTIONS } from "../../doctor_use_form_ver2/use/DoctorIUseFormVer2";
import ActionButton from "./ActionButton/ActionButton";

const { Option } = Select;

export const KEY_ACTION_BUTTON = {
  reset: "reset",
  save: "save",
  edit: "edit doc",
  doc_xong: "doc_xong",
  huy_doc: "huy_doc",
  huy_duyet: "huy_duyet",
  nhan_duyet: "nhan_duyet",
  edit_duyet: "edit_duyet",
  save_duyet: "save_duyet",
  duyet: "approve",
  preview: "preview",
  export: "export",
  AI: "AI",
  print: "print",
  exit: "exit",
  translate_multi: "translate_multi",
  translate_en: "translate_en",
  sign: "sign",
  verifySign: "verifySign",
  tra_ca: "tra_ca",
  consultation: "consultation",
  huy_consultation: "huy_consultation",
  tu_choi_consultation: "tu_choi_consultation",
};

export default function FormActionBar({
  onAction,
  onPrint,
  onReset,
  onPreview,
  onApprove,
  onGenAi,
  actionKeys,
  onEdit,
  isEdit = false,
  editId,
  onTranslate = undefined,
  onTranslateMulti = undefined,
  onExit = undefined,
  languageTranslate,
  onSign,
  patientDiagnose,
  onHuyDoc = () => {},
  onDocXong = () => {},
  onNhanDuyet = () => {},
  onHuyDuyet = () => {},
  onEditDuyet = () => {},
  onTraCa = () => {},
  onConsultation = () => {},
  onTuChoiConsultation = () => {},
  isSplitScreen = false,
}) {
  const navigate = useNavigate();
  const { userPackages, user, doctor } = useGlobalAuth();

  const availblePackage = getUsablePackageCodes(userPackages);

  const [langModalOpen, setLangModalOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState(null);
  const [visionItemKeys, setVisionItemKeys] = useState([]);

  const emptyF = () => {};

  const items = [
    {
      key: KEY_ACTION_BUTTON.reset,
      label: "RESET",
      icon: <ReloadOutlined />,
      onClick: onReset ?? emptyF,
    },
    {
      key: KEY_ACTION_BUTTON.save,
      label: "LƯU (ĐỌC) [Ctrl+S]",
      icon: <SaveOutlined />,
      color: "blue",
    },
    {
      key: KEY_ACTION_BUTTON.edit,
      label: `SỬA (ĐỌC)`,
      icon: <EditOutlined />,
      onClick: onEdit,
      color: "blue",
    },
    {
      key: KEY_ACTION_BUTTON.doc_xong,
      label: `ĐỌC XONG [Alt+D]`,
      icon: <FileDoneOutlined />,
      onClick: onDocXong,
      color: "blue",
    },
    {
      key: KEY_ACTION_BUTTON.huy_doc,
      label: `HỦY ĐỌC`,
      icon: <DeleteOutlined />,
      onClick: onHuyDoc,
      color: "red",
    },
    {
      key: KEY_ACTION_BUTTON.consultation,
      label: `HỘI CHẨN`,
      icon: <FileWordOutlined />,
      onClick: onConsultation,
      color: "consultation",
    },
    {
      key: KEY_ACTION_BUTTON.huy_consultation,
      label: `HỦY HỘI CHẨN`,
      icon: <DeleteOutlined />,
      onClick: onHuyDoc,
      color: "red",
    },
    {
      key: KEY_ACTION_BUTTON.tu_choi_consultation,
      label: `TỪ CHỐI HỘI CHẨN`,
      icon: <DeleteOutlined />,
      onClick: onTuChoiConsultation,
      color: "red",
    },
    {
      key: KEY_ACTION_BUTTON.nhan_duyet,
      label: `NHẬN DUYỆT`,
      icon: <FileWordOutlined />,
      onClick: onNhanDuyet,
      color: "green",
    },

    {
      key: KEY_ACTION_BUTTON.edit_duyet,
      label: `SỬA (DUYỆT)`,
      icon: <EditOutlined />,
      onClick: onEditDuyet,
      color: "green",
    },

    {
      key: KEY_ACTION_BUTTON.save_duyet,
      label: `LƯU (DUYỆT)`,
      icon: <SaveOutlined />,
      onClick: () => onAction(KEY_ACTION_BUTTON.save_duyet),
      color: "green",
    },
    {
      key: KEY_ACTION_BUTTON.duyet,
      label: "DUYỆT",
      icon: <CheckCircleOutlined />,
      onClick: onApprove ?? emptyF,
      color: "green",
    },

    {
      key: KEY_ACTION_BUTTON.huy_duyet,
      label: "HỦY DUYỆT",
      icon: <DeleteOutlined />,
      onClick: onHuyDuyet,
      color: "red",
    },
    {
      key: KEY_ACTION_BUTTON.tra_ca,
      label: "TRẢ CA",
      icon: <DeleteOutlined />,
      onClick: onTraCa,
      color: "red",
    },
    {
      key: KEY_ACTION_BUTTON.preview,
      label: "XEM TRƯỚC [Alt+P]",
      icon: <EyeOutlined />,
      onClick: onPreview ?? emptyF,
    },
    {
      key: KEY_ACTION_BUTTON.export,
      label: "EXPORT",
      icon: <ExportOutlined />,
      onClick: onPrint ?? emptyF,
      disabled: !editId,
    },
    {
      key: KEY_ACTION_BUTTON.AI,
      label: "AI GEN",
      icon: <GatewayOutlined />,
      onClick: onGenAi || emptyF,
    },
    {
      key: KEY_ACTION_BUTTON.print,
      label: "IN",
      icon: <PrinterOutlined />,
      onClick: onPrint || emptyF,
    },
    {
      key: KEY_ACTION_BUTTON.translate_multi,
      label: "DỊCH KHÁC",
      icon: <TranslationOutlined />,
      onClick: () => setLangModalOpen(true), // ✅ mở popup chọn ngôn ngữ
    },
    {
      key: KEY_ACTION_BUTTON.translate_en,
      label: "DỊCH ENGLISH",
      icon: <TranslationOutlined />,
      onClick: onTranslate || emptyF,
      disabled: !editId || languageTranslate != "vi",
    },
    {
      key: KEY_ACTION_BUTTON.exit,
      label: "EXIT",
      icon: <LogoutOutlined />,
      color: "red",
      onClick: () => {
        if (onExit) {
          onExit();
        } else {
          navigate(-1);
        }
      },
    },
    {
      key: KEY_ACTION_BUTTON.sign,
      label: "KÝ",
      onClick: onSign ?? emptyF,
      icon: <SignatureOutlined />,
    },

    {
      key: "verifySign",
      label: "Xác thực chữ ký",
      icon: <SignatureOutlined />,
    },
  ];

  const genButtonC = (it) => {
    const disabledReason = (() => {
      return null;
    })();

    const btn = (
      <ActionButton
        icon={it.icon}
        color={it.color}
        disabled={it.disabled}
        onClick={() => (it.onClick ? it.onClick() : onAction?.(it.key))}
      >
        {it.label}
      </ActionButton>
    );

    return disabledReason ? (
      <Tooltip title={disabledReason} placement="top">
        <span style={{ display: "block" }}>{btn}</span>
      </Tooltip>
    ) : (
      btn
    );
  };

  useEffect(() => {
    const {
      status,
      id_doctor_in_processing,
      id_receive_doctor,
      id_verify_doctor,
    } = patientDiagnose || {};

    let keys = [];
    const isAdmin = user?.id_role == USER_ROLE.ADMIN;

    if (
      !isAdmin &&
      doctor?.id &&
      patientDiagnose?.id_doctor_in_processing &&
      patientDiagnose?.id_doctor_in_processing != doctor?.id &&
      patientDiagnose?.id_receive_doctor != doctor?.id &&
      patientDiagnose?.id_verify_doctor != doctor?.id &&
      patientDiagnose?.id_consulting_doctor != doctor?.id
    ) {
      keys = [KEY_ACTION_BUTTON.exit];
      setVisionItemKeys(keys);

      return;
    }

    switch (status) {
      case PATIENT_DIAGNOSE_STATUS_CODE.NEW:
        keys = [KEY_ACTION_BUTTON.exit];
        break;

      case PATIENT_DIAGNOSE_STATUS_CODE.CONSULTATION:
        if (isAdmin || patientDiagnose?.id_receive_doctor == doctor?.id) {
          keys = [KEY_ACTION_BUTTON.exit, KEY_ACTION_BUTTON.huy_consultation];
        } else if (patientDiagnose?.id_consulting_doctor == doctor?.id) {
          keys = [
            KEY_ACTION_BUTTON.exit,
            KEY_ACTION_BUTTON.tu_choi_consultation,
          ];
        } else {
          keys = [KEY_ACTION_BUTTON.exit];
        }
        break;

      case PATIENT_DIAGNOSE_STATUS_CODE.IN_PROCESSING:
        const hasAssignedProcessingDoctor = !!(id_doctor_in_processing || id_receive_doctor);
        const canEditProcessing =
          isAdmin ||
          !hasAssignedProcessingDoctor ||
          (doctor?.id && (id_doctor_in_processing == doctor?.id || id_receive_doctor == doctor?.id));

        if (!canEditProcessing) {
          keys = [KEY_ACTION_BUTTON.exit];
        } else {
          keys = [
            KEY_ACTION_BUTTON.reset,
            editId && !isEdit
              ? KEY_ACTION_BUTTON.edit
              : KEY_ACTION_BUTTON.save,
            KEY_ACTION_BUTTON.doc_xong,
            KEY_ACTION_BUTTON.exit,
            KEY_ACTION_BUTTON.huy_doc,
            KEY_ACTION_BUTTON.consultation,
          ].filter(Boolean);
        }
        break;

      case PATIENT_DIAGNOSE_STATUS_CODE.READ_DONE:
        const hasAssignedReadDoctor = !!(id_doctor_in_processing || id_receive_doctor);
        const canActReadDone =
          isAdmin ||
          !hasAssignedReadDoctor ||
          (doctor?.id && (id_doctor_in_processing == doctor?.id || id_receive_doctor == doctor?.id));

        if (!canActReadDone) {
          keys = [KEY_ACTION_BUTTON.exit];
        } else {
          keys = [
            editId && !isEdit ? KEY_ACTION_BUTTON.edit : KEY_ACTION_BUTTON.save,
            KEY_ACTION_BUTTON.exit,
            KEY_ACTION_BUTTON.huy_doc,
            KEY_ACTION_BUTTON.nhan_duyet,
            KEY_ACTION_BUTTON.duyet,
            KEY_ACTION_BUTTON.translate_en,
            // KEY_ACTION_BUTTON.translate_multi,
          ];
        }
        break;

      case PATIENT_DIAGNOSE_STATUS_CODE.WAIT_VERIFY:
        const canActWaitVerify =
          isAdmin ||
          !doctor?.id ||
          id_receive_doctor == doctor?.id ||
          id_verify_doctor == doctor?.id;

        if (!canActWaitVerify) {
          keys = [KEY_ACTION_BUTTON.exit];
        } else {
          keys = [
            KEY_ACTION_BUTTON.reset,
            KEY_ACTION_BUTTON.exit,
            KEY_ACTION_BUTTON.huy_duyet,
            KEY_ACTION_BUTTON.tra_ca,
            editId && !isEdit
              ? KEY_ACTION_BUTTON.edit_duyet
              : KEY_ACTION_BUTTON.save_duyet,
            KEY_ACTION_BUTTON.duyet,
            KEY_ACTION_BUTTON.translate_en,
          ].filter(Boolean);
        }
        break;

      case PATIENT_DIAGNOSE_STATUS_CODE.VERIFIED:
        const canActVerified =
          isAdmin ||
          !doctor?.id ||
          id_verify_doctor == doctor?.id ||
          id_receive_doctor == doctor?.id;

        if (!canActVerified) {
          keys = [KEY_ACTION_BUTTON.exit];
        } else {
          keys = [
            KEY_ACTION_BUTTON.exit,
            KEY_ACTION_BUTTON.huy_duyet,
            KEY_ACTION_BUTTON.print,
            KEY_ACTION_BUTTON.preview,
            KEY_ACTION_BUTTON.translate_en,

            editId && !isEdit
              ? KEY_ACTION_BUTTON.edit_duyet
              : KEY_ACTION_BUTTON.save_duyet,
          ];
        }
        break;

      default:
        keys = [KEY_ACTION_BUTTON.exit];
        break;
    }

    if (editId && !keys.includes(KEY_ACTION_BUTTON.preview)) {
      keys.push(KEY_ACTION_BUTTON.preview);
    }

    setVisionItemKeys(keys);
  }, [patientDiagnose, doctor?.id, editId, isEdit]);

  return (
    <div className="no-print">
      <div
        data-formver3-action-bar
        className={styles.actionBar}
        style={
          isSplitScreen
            ? {
                position: 'sticky',
                bottom: 0,
                left: 0,
                right: 0,
                width: '100%',
                zIndex: 100,
                boxShadow: '0 -2px 10px rgba(0,0,0,0.08)',
                margin: '12px -14px -100px -14px',
                padding: '8px 14px',
                maxWidth: 'calc(100% + 28px)',
              }
            : undefined
        }
      >
        <div className={styles.actionGrid}>
          {!actionKeys?.length
            ? items
                .filter((it) => visionItemKeys.includes(it.key))
                .map((it) => genButtonC(it))
            : items
                .filter((i) => actionKeys.includes(i.key))
                .map((it) => genButtonC(it))}
        </div>
      </div>

      <Modal
        className="no-print"
        title="Chọn ngôn ngữ cần dịch"
        open={langModalOpen}
        onCancel={() => setLangModalOpen(false)}
        onOk={() => {
          if (!selectedLang) {
            toast.warn("Vui lòng chọn ngôn ngữ cần dịch!");
            return;
          }
          setLangModalOpen(false);

          onTranslateMulti?.({
            targetLang: selectedLang,
            sourceLang: languageTranslate,
          });
        }}
        okText="Dịch"
        cancelText="Hủy"
      >
        <Select
          showSearch
          style={{ width: "100%" }}
          placeholder="Chọn ngôn ngữ đích"
          value={selectedLang}
          onChange={(v) => setSelectedLang(v)}
          optionFilterProp="children"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <Option
              key={opt.value}
              value={opt.value}
              disabled={languageTranslate == opt.value}
            >
              {opt.label}
            </Option>
          ))}
        </Select>
      </Modal>
    </div>
  );
}
