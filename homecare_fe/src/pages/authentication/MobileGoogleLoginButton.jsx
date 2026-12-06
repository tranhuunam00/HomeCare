import React, { useState } from "react";
import { Button } from "antd";
import { GoogleOutlined } from "@ant-design/icons";
import { SocialLogin } from "@capgo/capacitor-social-login";
import { GOOGLE_WEB_CLIENT_ID } from "../../constant/platform";

let initPromise = null;
const ensureInit = () => {
  if (!initPromise) {
    initPromise = SocialLogin.initialize({
      google: {
        webClientId: GOOGLE_WEB_CLIENT_ID,
        // BE chỉ cần id_token -> bỏ bước xin accessToken (tránh treo trên BridgeActivity mặc định).
        skipAuthOnlyAuthorizationAfterSignIn: true,
      },
    }).catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
};

const isUserCancelledError = (err) => {
  const code = String(err?.code || "");
  const msg = String(err?.message || err || "");
  return code === "USER_CANCELLED" || /cancel/i.test(msg);
};

// Google Sign-In native cho app Android (Google chặn đăng nhập trong WebView).
// Trả về id_token y như nút GoogleLogin trên web để gọi cùng API /auth/google-login.
const MobileGoogleLoginButton = ({ onIdToken, onError }) => {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      await ensureInit();
      const res = await SocialLogin.login({ provider: "google", options: {} });
      const idToken = res?.result?.idToken;
      if (!idToken) throw new Error("Không nhận được id_token từ Google");
      await onIdToken(idToken);
    } catch (err) {
      if (!isUserCancelledError(err)) {
        console.error("[MobileGoogleLogin] Google Sign-In failed:", err);
        onError?.(err);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button block icon={<GoogleOutlined />} loading={loading} onClick={handleClick}>
      Đăng nhập với Google
    </Button>
  );
};

export default MobileGoogleLoginButton;
