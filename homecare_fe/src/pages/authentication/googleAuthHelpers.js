/**
 * Formats Google Sign-In errors from both native Android SDK and backend HTTP responses
 * so users see the actual cause instead of a generic masked message.
 */
export function formatGoogleAuthError(
  err,
  fallback = "Đăng nhập Google thất bại!",
) {
  const apiMessage = err?.response?.data?.message;
  if (typeof apiMessage === "string" && apiMessage.trim()) {
    return apiMessage.trim();
  }

  const rawMessage = err?.message;
  if (typeof rawMessage === "string" && rawMessage.trim()) {
    return rawMessage.trim();
  }

  return fallback;
}

/**
 * Exchanges a Google ID token for a HomeCare session via `/auth/google-login`.
 * Guards against backend responses that omit `data` on HTTP 2xx.
 */
export async function exchangeGoogleIdToken({
  idToken,
  apiClient,
  onSession,
}) {
  if (!idToken || typeof idToken !== "string") {
    throw new Error("Không nhận được id_token từ Google");
  }

  const res = await apiClient.post(
    "/auth/google-login",
    { id_token: idToken },
    { silent: true },
  );

  const payload = res?.data?.data;
  if (!payload?.token || !payload?.user) {
    const serverMsg = res?.data?.message;
    throw new Error(
      serverMsg && serverMsg !== "Request successful"
        ? serverMsg
        : "Máy chủ không trả về phiên đăng nhập Google",
    );
  }

  onSession({
    token: payload.token,
    user: payload.user,
    doctor: payload.doctor ?? null,
  });

  return payload;
}
