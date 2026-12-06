// src/pages/doctors/Profile.jsx
import React, { useState, useEffect } from "react";
import {
  Form,
  Input,
  DatePicker,
  Select,
  Button,
  Avatar,
  Upload,
  Row,
  Col,
  Typography,
  Tooltip,
  Spin,
  Tag,
} from "antd";
import { UploadOutlined, EditOutlined, UserOutlined } from "@ant-design/icons";
import { useParams } from "react-router-dom";
import styles from "./Profile.module.scss";
import API_CALL from "../../services/axiosClient";
import useToast from "../../hooks/useToast";
import dayjs from "dayjs";
import storage from "../../services/storage";
import { USER_ROLE } from "../../constant/app";
import { useGlobalAuth } from "../../contexts/AuthContext";
import { ACADEMIC_TITLES, DEGREES } from "../../constant/app";

const { Option } = Select;
const { Title, Text } = Typography;

export const E_SIGNATURE_TYPES = {
  NONE: "none",
  SMARTCA: "smartca",
};

export const E_SIGNATURE_OPTIONS = [
  {
    value: E_SIGNATURE_TYPES.NONE,
    label: "Không set",
  },
  {
    value: E_SIGNATURE_TYPES.SMARTCA,
    label: "SmartCa VNPT",
  },
];

const Profile = () => {
  const { idDoctor } = useParams();
  const [form] = Form.useForm();
  const [isEditing, setIsEditing] = useState(false);
  const [signatureUrl, setSignatureUrl] = useState();
  const [avatarUrl, setAvatarUrl] = useState();
  const [avatarFile, setAvatarFile] = useState(null);
  const [signatureFile, setSignatureFile] = useState(null);
  const [clinics, setClinics] = useState([]);
  const [authorizedClinics, setAuthorizedClinics] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user, doctor, setDoctor } = useGlobalAuth();
  // Mã D-SONO quyết định danh tính bác sĩ khi đăng nhập / ký trên D-SONO -> chỉ Quản trị viên được đặt
  const canEditDsonoCode = Number(user?.id_role) === USER_ROLE.ADMIN;
  const { showSuccess, showError, showWarning } = useToast();
  const eSignatureType = Form.useWatch("e_signature_url", form);

  const [credentialOptions, setCredentialOptions] = useState([]);

  const [signVerified, setSignVerified] = useState(false);
  const [hasSavedSmartcaPassword, setHasSavedSmartcaPassword] = useState(false);

  const realId = idDoctor || doctor?.id;

  const fetchDoctorSignInfo = async () => {
    try {
      const res = await API_CALL.get("/doctor-sign/info");
      const signInfo = res.data?.data;

      if (!signInfo) return;

      // Ví dụ response
      // {
      //   type: "smartca",
      //   username: "abc123",
      //   status: "ACTIVE"
      // }

      form.setFieldsValue({
        e_signature_url: signInfo.partnerName || "none",
        smartca_username: signInfo.username,
        // BE không trả mật khẩu SmartCA nữa; để trống = giữ mật khẩu đã lưu
        smartca_password: undefined,
      });
      setHasSavedSmartcaPassword(!!signInfo.has_password);

      if (signInfo.partnerName == "smartca" && signInfo.credentialId) {
        setCredentialOptions([
          {
            value: signInfo.credentialId,
            label: `Credential: ${signInfo.credentialId}`,
          },
        ]);

        form.setFieldsValue({
          credentialId: signInfo.credentialId,
        });

        setSignVerified(true);
      }
    } catch (error) {
      console.error("Lỗi lấy thông tin chữ ký:", error);
    }
  };

  const fetchAuthorizedClinics = async (id) => {
    try {
      const res = await API_CALL.get(`/doctor/clinics/${id}`);
      setAuthorizedClinics(res.data?.data || []);
    } catch (error) {
      console.error("Lỗi lấy danh sách phân quyền phòng khám:", error);
    }
  };

  useEffect(() => {
    if (realId) {
      fetchDoctorById(realId);
      fetchDoctorSignInfo(); // ✅ call chữ ký
      fetchAuthorizedClinics(realId);
    }
  }, [realId]);

  useEffect(() => {
    if (eSignatureType === "none") {
      setCredentialOptions([]);
      form.setFieldsValue({ credentialId: null });
      setSignVerified(false);
    }
  }, [eSignatureType]);

  const fetchClinics = async () => {
    try {
      const res = await API_CALL.get("/clinics", {
        params: { page: 1, limit: 1000 },
      });
      setClinics(res.data.data.data);
    } catch (error) {
      console.error("Lỗi lấy danh sách phòng khám:", error);
    }
  };

  const handleCheckSmartCA = async () => {
    setCredentialOptions([]);
    form.setFieldsValue({ credentialId: null });

    const username = form.getFieldValue("smartca_username");
    const password = form.getFieldValue("smartca_password");
    const partnerName = form.getFieldValue("e_signature_url");

    if (!username || !password) {
      showError(
        hasSavedSmartcaPassword
          ? "Nhập lại Password SmartCA để kiểm tra (mật khẩu đã lưu không hiển thị vì lý do bảo mật)"
          : "Vui lòng nhập Username và Password SmartCA",
      );
      return;
    }

    try {
      setLoading(true);

      const res = await API_CALL.post("/doctor-sign/check-login-smartCa", {
        username,
        password,
        partnerName,
      });

      const data = res.data?.data;

      if (!data) {
        showError("Không có credential nào được trả về");
        return;
      }

      // Convert object → dropdown options
      const options = Object.entries(data).map(([credentialId, info]) => {
        const subject = info.cert?.subjectDN || "";
        const cnMatch = subject.match(/CN=([^,]+)/);
        const cn = cnMatch ? cnMatch[1] : "Không rõ tên";

        const validTo = info.cert?.validTo;
        const readableDate = validTo ? validTo.slice(0, 8) : "";

        return {
          value: credentialId,
          label: `${cn} - Hết hạn: ${readableDate}`,
        };
      });

      setCredentialOptions(options);
      setSignVerified(true);

      showSuccess("Đăng nhập SmartCA thành công!");
    } catch (error) {
      showError("Sai username hoặc password SmartCA");
      setSignVerified(false);
    } finally {
      setLoading(false);
    }
  };

  const fetchDoctorById = async (id) => {
    try {
      setLoading(true);
      const res = await API_CALL.get(`/doctor/${id}`);
      const data = res.data.data;

      if (data) {
        setAvatarUrl(data?.avatar_url);
        setSignatureUrl(data?.signature_url);
        setDoctor(data);
        storage.set("DOCTOR", data);
        form.setFieldsValue({
          ...data,
          dob: data.dob ? dayjs(data.dob, "YYYY-MM-DD") : null,
          email: data?.id_user_user?.email,
          academic_title: data.academic_title,
          degree: data.degree,
        });
      }
    } catch (err) {
      console.error("Lỗi khi lấy thông tin bác sĩ theo ID:", err);
      showError("Không thể lấy dữ liệu bác sĩ");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClinics();
  }, []);

  const handleSignaturePreview = (file) => {
    const previewUrl = URL.createObjectURL(file);
    setSignatureUrl(previewUrl);
    setSignatureFile(file);
    return false;
  };

  const handleAvatarPreview = (file) => {
    setAvatarFile(file);
    setAvatarUrl(URL.createObjectURL(file));
    return false;
  };

  const onFinish = async (values) => {
    try {
      if (values.e_signature_url === "smartca") {
        if (values.smartca_username && !signVerified) {
          showWarning("Chưa kiểm tra SmartCA thành công, chữ ký số SmartCA tạm thời chưa kích hoạt.");
        }
      }
      setLoading(true);

      if (values.e_signature_url === E_SIGNATURE_TYPES.NONE) {
        await API_CALL.del("/doctor-sign/delete");
      }

      if (
        values.e_signature_url !== E_SIGNATURE_TYPES.NONE &&
        values.smartca_username &&
        signVerified &&
        values.credentialId
      ) {
        await API_CALL.post("/doctor-sign/apply-sign", {
          username: values.smartca_username,
          password: values.smartca_password,
          partnerName: values.e_signature_url,
          credentialId: values.credentialId,
        });
      }

      const formData = new FormData();
      formData.append("full_name", values.full_name);
      formData.append("phone_number", values.phone_number);
      formData.append("description", values.description);
      formData.append("id_clinic", values.id_clinic);
      formData.append("gender", values.gender);
      formData.append("e_signature_url", values.e_signature_url);
      formData.append("academic_title", values.academic_title || "");
      formData.append("degree", values.degree || "");
      formData.append(
        "dob",
        values.dob ? dayjs(values.dob).format("YYYY-MM-DD") : null,
      );

      if (avatarFile) formData.append("avatar", avatarFile);
      if (signatureFile) formData.append("signature", signatureFile);

      const updateRes = await API_CALL.put(`/doctor/${realId}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const updatedDoctor = updateRes.data?.data;
      if (updatedDoctor) {
        setDoctor(updatedDoctor);
        storage.set("DOCTOR", updatedDoctor);
        if (updatedDoctor.avatar_url) {
          setAvatarUrl(updatedDoctor.avatar_url);
        }
        if (updatedDoctor.signature_url) {
          setSignatureUrl(updatedDoctor.signature_url);
        }
      } else {
        await fetchDoctorById(realId);
      }

      setAvatarFile(null);
      setSignatureFile(null);
      showSuccess("Cập nhật thông tin & chữ ký thành công");
      setIsEditing(false);
    } catch (error) {
      console.error("Update error:", error);
      showError(error?.response?.data?.message || "Cập nhật thất bại");
    } finally {
      setLoading(false);
    }
  };

  const editableFields = [
    "e_signature_url",
    "phone_number",
    "gender",
    "full_name",
    "dob",
  ];
  const renderItem = (label, name, children) => (
    <Form.Item label={label} name={name}>
      {isEditing && editableFields.includes(name) ? (
        children
      ) : (
        <Text>
          {(() => {
            const value = form.getFieldValue(name);
            if (name === "dob" && value)
              return dayjs(value).format("DD-MM-YYYY");
            return value || "-";
          })()}
        </Text>
      )}
    </Form.Item>
  );

  return (
    <div className={styles.profileContainer}>
      <Spin spinning={loading}>
        <div className={styles.profileTitleWrapper}>
          <Title level={3} className={styles.profileTitle}>
            Thông Tin Cá Nhân
          </Title>
          <Tooltip
            title={isEditing ? "Chuyển sang chế độ xem" : "Chỉnh sửa thông tin"}
          >
            <EditOutlined
              onClick={() => setIsEditing(!isEditing)}
              style={{ fontSize: 18, marginLeft: 12, cursor: "pointer" }}
            />
          </Tooltip>
        </div>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          className={styles.boldLabel}
        >
          <Row gutter={[16, 12]}>
            <Col xs={24} md={18}>
              <Row gutter={12}>
                <Col xs={24} md={10}>
                  <Form.Item
                    label="Họ và tên"
                    name="full_name"
                    rules={[
                      { required: true, message: "Vui lòng nhập họ và tên" },
                    ]}
                    style={{ marginBottom: 12 }}
                  >
                    {isEditing && editableFields.includes("full_name") ? (
                      <Input placeholder="Nguyễn Văn A" />
                    ) : (
                      <Text>{form.getFieldValue("full_name") || "-"}</Text>
                    )}
                  </Form.Item>
                </Col>
                <Col xs={12} md={4}>
                  <Form.Item
                    label="Ngày sinh"
                    name="dob"
                    rules={[
                      { required: true, message: "Vui lòng chọn ngày sinh" },
                    ]}
                    style={{ marginBottom: 12 }}
                  >
                    {isEditing && editableFields.includes("dob") ? (
                      <DatePicker
                        style={{ width: "100%" }}
                        format="DD-MM-YYYY"
                        placeholder="Chọn ngày"
                      />
                    ) : (
                      <Text>
                        {form.getFieldValue("dob")
                          ? dayjs(form.getFieldValue("dob")).format(
                              "DD-MM-YYYY",
                            )
                          : "-"}
                      </Text>
                    )}
                  </Form.Item>
                </Col>
                <Col xs={12} md={4}>
                  <Form.Item
                    label="Giới tính"
                    name="gender"
                    rules={[
                      { required: true, message: "Vui lòng chọn giới tính" },
                    ]}
                    style={{ marginBottom: 12 }}
                  >
                    {isEditing && editableFields.includes("gender") ? (
                      <Select placeholder="Chọn giới tính">
                        <Option value="Nam">Nam</Option>
                        <Option value="Nữ">Nữ</Option>
                      </Select>
                    ) : (
                      <Text>{form.getFieldValue("gender") || "-"}</Text>
                    )}
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="Email"
                    name="email"
                    rules={[
                      {
                        required: true,
                        type: "email",
                        message: "Vui lòng nhập email hợp lệ",
                      },
                    ]}
                    style={{ marginBottom: 12 }}
                  >
                    {isEditing ? (
                      <Input placeholder="abc@gmail.com" />
                    ) : (
                      <Text>
                        {form.getFieldValue("email") || "Chưa có email"}
                      </Text>
                    )}
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    label="Số điện thoại"
                    name="phone_number"
                    rules={[
                      {
                        required: true,
                        message: "Vui lòng nhập số điện thoại",
                      },
                    ]}
                    style={{ marginBottom: 12 }}
                  >
                    {isEditing ? (
                      <Input placeholder="0912345678" />
                    ) : (
                      <Text>{form.getFieldValue("phone_number") || "-"}</Text>
                    )}
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={12}>
                <Col xs={12} sm={12}>
                  <Form.Item label="Học hàm" name="academic_title" style={{ marginBottom: 12 }}>
                    {isEditing ? (
                      <Select placeholder="Chọn học hàm">
                        {ACADEMIC_TITLES.map((item) => (
                          <Option key={item.value} value={item.value}>
                            {item.label}
                          </Option>
                        ))}
                      </Select>
                    ) : (
                      <Text>
                        {ACADEMIC_TITLES.find(
                          (item) =>
                            item.value === form.getFieldValue("academic_title"),
                        )?.label || "-"}
                      </Text>
                    )}
                  </Form.Item>
                </Col>

                <Col xs={12} sm={12}>
                  <Form.Item label="Học vị" name="degree" style={{ marginBottom: 12 }}>
                    {isEditing ? (
                      <Select placeholder="Chọn học vị">
                        {DEGREES.map((item) => (
                          <Option key={item.value} value={item.value}>
                            {item.label}
                          </Option>
                        ))}
                      </Select>
                    ) : (
                      <Text>
                        {DEGREES.find(
                          (item) => item.value === form.getFieldValue("degree"),
                        )?.label || "-"}
                      </Text>
                    )}
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item label="Lý lịch khoa học" name="description" style={{ marginBottom: 12 }}>
                {isEditing ? (
                  <Input.TextArea />
                ) : (
                  <Text>{form.getFieldValue("description")}</Text>
                )}
              </Form.Item>
              <Form.Item
                rules={[
                  { required: true, message: "Vui lòng chọn phòng khám" },
                ]}
                label="Phòng khám"
                name="id_clinic"
                style={{ marginBottom: 12 }}
              >
                <Select
                  placeholder="Chọn phòng khám"
                  showSearch
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    option?.children
                      ?.toLowerCase()
                      ?.includes(input.toLowerCase())
                  }
                  disabled={!isEditing}
                >
                  {clinics.map((clinic) => (
                    <Option key={clinic.id} value={clinic.id}>
                      {clinic.name}
                    </Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                label="Mã Bác sĩ D-SONO"
                name="dsono_doctor_code"
                style={{ marginBottom: 12 }}
                tooltip={
                  canEditDsonoCode
                    ? "Mã định danh bác sĩ trên ứng dụng D-SONO (vd: BS_VINH). Khi bác sĩ ký kết quả siêu âm trên D-SONO, hệ thống sẽ tự động liên thông kết quả với hồ sơ bác sĩ này."
                    : "Mã liên thông D-SONO do Quản trị viên HomeCare cấp. Liên hệ quản trị viên nếu cần đổi."
                }
              >
                <Input
                  placeholder={canEditDsonoCode ? "VD: BS_VINH hoặc DOC_1793261504124" : "Chưa được cấp - liên hệ Quản trị viên"}
                  disabled={!isEditing || !canEditDsonoCode}
                  style={{ fontWeight: "bold", fontFamily: "monospace" }}
                />
              </Form.Item>

              {authorizedClinics.length > 0 && (
                <div style={{ marginTop: 8, marginBottom: 12 }}>
                  <span style={{ color: "#1e3a8a", fontSize: "13px", display: "block", marginBottom: 8, fontWeight: "600" }}>
                    Phòng khám khác được phân quyền truy cập
                  </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {authorizedClinics.map((item) => {
                      const clinic = clinics.find((c) => c.id == item.id_clinic);
                      return (
                        <Tag
                          key={item.id_clinic}
                          color="blue"
                          style={{
                            padding: "4px 10px",
                            borderRadius: 6,
                            margin: 0,
                            fontWeight: 500,
                            border: "1px solid #bfdbfe",
                            background: "#eff6ff",
                            color: "#1e40af"
                          }}
                        >
                          {clinic?.name || `Phòng khám ${item.id_clinic}`}
                        </Tag>
                      );
                    })}
                  </div>
                </div>
              )}

              <Col xs={24} sm={12} md={10} className={styles.signatureSection}>
                <Form.Item
                  label="Chữ ký"
                  name="signature"
                  rules={[
                    {
                      validator: (_, value) => {
                        if (signatureUrl || value) {
                          return Promise.resolve();
                        }
                        return Promise.reject("Vui lòng tải chữ ký");
                      },
                    },
                  ]}
                  style={{ width: "100%", marginBottom: 12 }}
                >
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                    {signatureUrl ? (
                      <img
                        src={signatureUrl}
                        alt="Chữ ký"
                        className={styles.signature}
                      />
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          maxWidth: 260,
                          height: 110,
                          borderRadius: 8,
                          border: "1px dashed #cbd5e1",
                          background: "#f8fafc",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#94a3b8",
                          fontSize: 12,
                        }}
                      >
                        Chưa có chữ ký
                      </div>
                    )}
                    <Upload
                      accept=".jpg,.jpeg,.png"
                      showUploadList={false}
                      beforeUpload={handleSignaturePreview}
                      disabled={!isEditing}
                    >
                      <Button icon={<UploadOutlined />} disabled={!isEditing}>
                        Đổi chữ ký
                      </Button>
                    </Upload>
                  </div>
                </Form.Item>
              </Col>
            </Col>
            <Col xs={24} md={6} className={styles.avatarSection}>
              <Form.Item
                label="Ảnh đại diện"
                name="avatar"
                rules={[
                  {
                    validator: (_, value) => {
                      if (avatarUrl || value) {
                        return Promise.resolve();
                      }
                      return Promise.reject("Vui lòng tải ảnh đại diện");
                    },
                  },
                ]}
                style={{ width: "100%", marginBottom: 12 }}
              >
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                  <Avatar
                    size={110}
                    src={avatarUrl || undefined}
                    icon={<UserOutlined />}
                    className={styles.avatar}
                  />
                  <Upload
                    accept=".jpg,.jpeg,.png"
                    showUploadList={false}
                    beforeUpload={handleAvatarPreview}
                    disabled={!isEditing}
                  >
                    <Button icon={<UploadOutlined />} disabled={!isEditing}>
                      Đổi Ảnh Đại Diện
                    </Button>
                  </Upload>
                </div>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="Chữ ký điện tử"
            name="e_signature_url"
            rules={[
              { required: true, message: "Vui lòng chọn chữ ký điện tử" },
            ]}
          >
            {isEditing ? (
              <Select placeholder="Chọn loại chữ ký">
                {E_SIGNATURE_OPTIONS.map((item) => (
                  <Option key={item.value} value={item.value}>
                    {item.label}
                  </Option>
                ))}
              </Select>
            ) : (
              <Text>
                {E_SIGNATURE_OPTIONS.find(
                  (item) =>
                    item.value === form.getFieldValue("e_signature_url"),
                )?.label || "Không set"}
              </Text>
            )}
          </Form.Item>

          {eSignatureType === "smartca" && (
            <Row gutter={[12, 8]} align="bottom">
              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  label="SmartCA Username"
                  name="smartca_username"
                  rules={[
                    {
                      required: true,
                      message: "Vui lòng nhập username SmartCA",
                    },
                  ]}
                  style={{ marginBottom: 8 }}
                >
                  <Input
                    disabled={!isEditing}
                    placeholder="Nhập username SmartCA"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} sm={12} md={8}>
                <Form.Item
                  label="SmartCA Password"
                  name="smartca_password"
                  rules={[
                    {
                      required: !hasSavedSmartcaPassword,
                      message: "Vui lòng nhập password SmartCA",
                    },
                  ]}
                  style={{ marginBottom: 8 }}
                >
                  <Input.Password
                    disabled={!isEditing}
                    placeholder={
                      hasSavedSmartcaPassword
                        ? "Đã lưu — để trống nếu không đổi"
                        : "Nhập password SmartCA"
                    }
                  />
                </Form.Item>
              </Col>

              <Col
                xs={24}
                md={8}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 8,
                  flexWrap: "wrap",
                }}
              >
                <Button
                  type="primary"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleCheckSmartCA();
                  }}
                  disabled={!isEditing}
                  htmlType="button"
                >
                  Check
                </Button>

                {signVerified ? (
                  <Text type="success" style={{ whiteSpace: "nowrap" }}>
                    ✔ OK
                  </Text>
                ) : (
                  <Text type="danger" style={{ whiteSpace: "nowrap" }}>
                    ✖ Not verified
                  </Text>
                )}
              </Col>
            </Row>
          )}
          {signVerified && credentialOptions.length > 0 && (
            <Row gutter={12} style={{ marginTop: 12 }}>
              <Col xs={24} sm={16} md={12}>
                <Form.Item
                  label="Credential ID"
                  name="credentialId"
                  rules={[
                    { required: true, message: "Vui lòng chọn Credential ID!" },
                  ]}
                >
                  <Select placeholder="Chọn Credential ID">
                    {credentialOptions.map((opt) => (
                      <Select.Option key={opt.value} value={opt.value}>
                        {opt.label}
                      </Select.Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            </Row>
          )}

          <Row justify="space-between" style={{ marginTop: 24 }}>
            <Col>
              {isEditing && (
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                >
                  Lưu thay đổi
                </Button>
              )}
            </Col>
          </Row>
        </Form>
      </Spin>
    </div>
  );
};

export default Profile;
