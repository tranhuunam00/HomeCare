// src/utils/axiosClient.js
import axios from "axios";
import STORAGE from "./storage";
import { toast } from "react-toastify";

const apiEndPoint = `${
  import.meta.env.VITE_API_ENDPOINT || "https://default-url.com"
}/api`;

const axiosInstance = axios.create({
  baseURL: apiEndPoint,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
  paramsSerializer: {
    serialize: (params) => {
      const parts = [];
      Object.entries(params).forEach(([key, value]) => {
        if (value === null || value === undefined) return;
        if (Array.isArray(value)) {
          value.forEach((v) => parts.push(`${encodeURIComponent(key)}[]=${encodeURIComponent(v)}`));
        } else {
          parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
        }
      });
      return parts.join("&");
    },
  },
});

// ✅ Request Interceptor (đính token nếu có)
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("TOKEN");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ✅ Response Interceptor: token hết hạn / không hợp lệ -> đăng xuất và về trang đăng nhập.
// BE không có cơ chế refresh token (bản cũ gọi /users/refresh-token không tồn tại).
let redirectingToLogin = false;
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const hadToken = !!localStorage.getItem("TOKEN");
    const isAuthCall = url.startsWith("/auth/");

    if (status === 401 && hadToken && !isAuthCall && !redirectingToLogin) {
      redirectingToLogin = true;
      STORAGE.clearAuth();
      if (window.location.pathname !== "/login") {
        toast.warn("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.", { toastId: "session-expired" });
        window.location.href = "/login";
      } else {
        redirectingToLogin = false;
      }
    }

    return Promise.reject(error);
  }
);

const withErrorToast =
  (fn, defaultMsg) =>
  async (...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      const hasSilentFlag = args.some(
        (arg) => arg && typeof arg === "object" && arg.silent === true,
      );
      const isUnauthBackground =
        err?.response?.status === 401 && !localStorage.getItem("TOKEN");

      if (!hasSilentFlag && !isUnauthBackground) {
        const msg = err?.response?.data?.message || defaultMsg;
        toast.error(msg, { toastId: msg });
      }
      throw err;
    }
  };

// ✅ Method wrappers
const get = withErrorToast(
  (url, config) => axiosInstance.get(url, config),
  "Lỗi khi GET dữ liệu"
);
const post = withErrorToast(
  (url, data, config) => axiosInstance.post(url, data, config),
  "Lỗi khi POST dữ liệu"
);
const put = withErrorToast(
  (url, data, config) => axiosInstance.put(url, data, config),
  "Lỗi khi PUT dữ liệu"
);
const del = withErrorToast(
  (url, data, config) => axiosInstance.delete(url, { data, ...config }),
  "Lỗi khi DELETE dữ liệu"
);

const postForm = withErrorToast(
  (url, data, config) =>
    axiosInstance.post(url, data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  "Lỗi khi upload form"
);

const patchForm = withErrorToast(
  (url, data, config) =>
    axiosInstance.patch(url, data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  "Lỗi khi upload form"
);

const putForm = withErrorToast(
  (url, data, config) =>
    axiosInstance.put(url, data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  "Lỗi khi update form"
);

const patch = withErrorToast(
  (url, data, config) => axiosInstance.patch(url, data, config),
  "Lỗi khi PATCH dữ liệu"
);

const API_CALL = {
  get,
  post,
  put,
  del,
  patch,
  postForm,
  putForm,
  patchForm,
};

export default API_CALL;
