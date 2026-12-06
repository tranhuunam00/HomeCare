// Bản build cho app mobile (Capacitor): `npm run build:mobile` -> VITE_APP_TARGET=mobile (.env.mobile).
// App chỉ dành cho bác sĩ: bỏ landing page / trang giới thiệu; Google login dùng Sign-In native
// (Google chặn đăng nhập trong WebView). Logic nghiệp vụ và API giữ nguyên như bản web.
import { Capacitor } from "@capacitor/core";

export const IS_MOBILE_APP = import.meta.env.VITE_APP_TARGET === "mobile";

// Đang chạy trong app native (Android/iOS) — khác với chạy bản mobile trên trình duyệt để test.
export const IS_NATIVE_APP = Capacitor.isNativePlatform();

// Web OAuth client ID — dùng chung cho Google login trên web (GoogleOAuthProvider) và app Android
// (Credential Manager cần đúng Web client ID để id_token có aud khớp với BE).
export const GOOGLE_WEB_CLIENT_ID =
  "506643667310-r9u7425ui324en7kh17sskspj5e55kte.apps.googleusercontent.com";
