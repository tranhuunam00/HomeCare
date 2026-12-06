import { AppLauncher } from "@capacitor/app-launcher";
import { IS_NATIVE_APP } from "../constant/platform";

// Mở phần mềm D-SONO (siêu âm) cho 1 ca (hoặc trang chủ D-SONO nếu không truyền ca) từ HomeCare.
// Luôn HTTPS: trang D-SONO yêu cầu bác sĩ gõ email + mật khẩu HomeCare.
export const DEFAULT_DSONO_URL = "https://dsono.home-care.vn";
const DSONO_PACKAGE = "com.dsono.myapp";

export function getDsonoBaseUrl(env = import.meta.env) {
  const raw = String(env?.VITE_DSONO_URL || "").trim().replace(/\/+$/, "");
  // Chặn cấu hình nhầm http:// (trừ localhost khi dev)
  if (!raw || (/^http:\/\//i.test(raw) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(raw))) {
    return DEFAULT_DSONO_URL;
  }
  return raw;
}

/** Tham số mở ca trên D-SONO (đã mã hoá URL đầy đủ) */
export function buildDsonoCaseQuery(pd) {
  return new URLSearchParams({
    accessionNo: String(pd?.id ?? ""),
    pid: String(pd?.PID ?? ""),
    patientName: String(pd?.name ?? ""),
    gender: String(pd?.gender ?? ""),
    source: "HOMECARE",
  }).toString();
}

export function buildDsonoCaseUrl(pd, env) {
  return `${getDsonoBaseUrl(env)}?${buildDsonoCaseQuery(pd)}`;
}

/**
 * - App D-RADS native (WebView không hiểu intent://): nếu máy có app D-SONO thì mở qua deep link
 *   dsono://open?..., chưa cài thì mở web D-SONO bằng trình duyệt ngoài.
 * - Android web (Chrome): thử mở app D-SONO qua intent:// kèm browser_fallback_url.
 * - Máy tính / trường hợp khác: mở tab mới.
 */
export function openDsonoForCase(pd, { userAgent = navigator.userAgent, env } = {}) {
  const baseUrl = getDsonoBaseUrl(env);
  const query = pd ? buildDsonoCaseQuery(pd) : "";
  const targetUrl = query ? `${baseUrl}?${query}` : baseUrl;

  if (IS_NATIVE_APP) {
    const deepLink = `dsono://open${query ? `?${query}` : ""}`;
    AppLauncher.canOpenUrl({ url: DSONO_PACKAGE })
      .then(({ value }) => (value ? AppLauncher.openUrl({ url: deepLink }) : Promise.reject()))
      .catch(() => window.open(targetUrl, "_blank", "noopener,noreferrer"));
    return targetUrl;
  }

  if (pd && /android/i.test(userAgent)) {
    window.location.href = `intent://open?${query}#Intent;scheme=dsono;package=${DSONO_PACKAGE};S.browser_fallback_url=${encodeURIComponent(targetUrl)};end`;
    return targetUrl;
  }

  window.open(targetUrl, "_blank", "noopener,noreferrer");
  return targetUrl;
}
