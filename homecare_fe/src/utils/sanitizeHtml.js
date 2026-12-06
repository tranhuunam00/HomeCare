import DOMPurify from "dompurify";

/**
 * Lọc HTML trước khi render bằng dangerouslySetInnerHTML.
 * Nội dung mẫu in / kết quả do người dùng nhập (hoặc nhận từ D-SONO) nên phải chặn <script>,
 * on*="..." và javascript: — token đăng nhập nằm trong localStorage, XSS = mất phiên.
 * Giữ lại style/table/img (kể cả data: URI) và <input> của form editor.
 */
export default function sanitizeHtml(html) {
  if (html == null) return "";
  return DOMPurify.sanitize(String(html), {
    FORCE_BODY: true, // giữ <style> đứng đầu chuỗi
    ADD_TAGS: ["style"],
    ADD_ATTR: ["target", "contenteditable"],
  });
}
