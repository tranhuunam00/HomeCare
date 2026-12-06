import { describe, it, expect, vi } from "vitest";
import {
  exchangeGoogleIdToken,
  formatGoogleAuthError,
} from "../googleAuthHelpers";

describe("googleAuthHelpers", () => {
  describe("formatGoogleAuthError", () => {
    it("ưu tiên thông báo lỗi từ backend response.data.message", () => {
      const err = {
        message: "Request failed with status code 401",
        response: { data: { message: "Token Google không hợp lệ" } },
      };
      expect(formatGoogleAuthError(err)).toBe("Token Google không hợp lệ");
    });

    it("trả về err.message khi lỗi từ native SDK Android", () => {
      const err = new Error("Google Sign-In failed: [16] Account reauth failed");
      expect(formatGoogleAuthError(err)).toBe(
        "Google Sign-In failed: [16] Account reauth failed",
      );
    });

    it("dùng fallback khi không có thông điệp lỗi", () => {
      expect(formatGoogleAuthError(null, "Fallback error")).toBe(
        "Fallback error",
      );
    });
  });

  describe("exchangeGoogleIdToken", () => {
    it("từ chối khi thiếu hoặc sai kiểu idToken", async () => {
      const apiClient = { post: vi.fn() };
      await expect(
        exchangeGoogleIdToken({ idToken: "", apiClient, onSession: vi.fn() }),
      ).rejects.toThrow("Không nhận được id_token từ Google");
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it("ném lỗi rõ ràng khi server trả 201 nhưng thiếu data (bug nuốt lỗi)", async () => {
      const apiClient = {
        post: vi.fn().mockResolvedValue({
          data: { success: true, message: "Request successful", statusCode: 201 },
        }),
      };
      const onSession = vi.fn();
      await expect(
        exchangeGoogleIdToken({
          idToken: "fake-id-token",
          apiClient,
          onSession,
        }),
      ).rejects.toThrow("Máy chủ không trả về phiên đăng nhập Google");
      expect(onSession).not.toHaveBeenCalled();
    });

    it("lưu session và trả payload khi API /auth/google-login thành công", async () => {
      const payload = {
        token: "jwt-123",
        user: { id: 5, email: "bs@homecare.vn", id_role: 2 },
        doctor: { id: 9, full_name: "BS Test" },
      };
      const apiClient = {
        post: vi.fn().mockResolvedValue({ data: { success: true, data: payload } }),
      };
      const onSession = vi.fn();

      const res = await exchangeGoogleIdToken({
        idToken: "valid-id-token",
        apiClient,
        onSession,
      });

      expect(apiClient.post).toHaveBeenCalledWith(
        "/auth/google-login",
        { id_token: "valid-id-token" },
        { silent: true },
      );
      expect(onSession).toHaveBeenCalledWith(payload);
      expect(res).toEqual(payload);
    });
  });
});
