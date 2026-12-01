# 0009. Quên mật khẩu

Trạng thái: đã chấp nhận (2026-12-01)

## Bối cảnh

App đăng nhập bằng email và mật khẩu nhưng không có cách lấy lại mật khẩu: người quên mật khẩu bị kẹt (bấm Đăng nhập chỉ báo "Email hoặc mật khẩu chưa đúng"). Gửi thư đặt lại từ trang quản trị Supabase cũng không giúp được, vì app dùng luồng PKCE nên liên kết chỉ hoạt động khi chính app đã yêu cầu nó.

## Quyết định

- **Yêu cầu:** màn đăng nhập (tab "Đăng nhập") có nút "Quên mật khẩu?" mở form chỉ có ô email. Bấm gửi thì app gọi `resetPasswordForEmail` với địa chỉ chuyển hướng là màn `reset-password` của chính app.
- **Không lộ tài khoản có hay không:** thông báo luôn nói "Nếu {email} có tài khoản, một email đặt lại mật khẩu đã được gửi" (Supabase cũng không báo lỗi cho email lạ).
- **Màn đặt mật khẩu mới** (`app/reset-password.js`, nội dung ở `ResetPasswordScreen`): mở liên kết trong thư là có phiên đăng nhập (trên web thư viện tự đổi mã trên địa chỉ thành phiên; trên điện thoại màn hình tự đổi mã nhận từ liên kết sâu). Màn hỏi mật khẩu mới hai lần (tối thiểu 6 ký tự, phải giống nhau), gọi `updateUser`, rồi báo xong và mời vào app. Không có phiên (liên kết hết hạn, đã dùng, hoặc mở ở trình duyệt khác) thì báo rõ và đưa về màn đăng nhập.
- **Không dựa vào sự kiện `PASSWORD_RECOVERY`:** màn hình kiểm tra trực tiếp có phiên hay không, để không phụ thuộc thứ tự khởi động giữa thư viện và giao diện.
- **Địa chỉ liên kết trong email** (`appLink`): giữ đường dẫn con mà web được phục vụ (`/Slotwise/`) bằng `experiments.baseUrl` của Expo. Cách cũ chỉ dùng `window.location.origin` nên thư xác nhận đăng ký trỏ về gốc `github.io` thay vì app; cùng hàm này nay cũng dùng cho thư xác nhận đăng ký.
- **Lỗi thân thiện:** thêm hai loại thông báo: "Mật khẩu mới phải khác mật khẩu cũ" và "Liên kết đã hết hạn hoặc đã dùng rồi".

## Yêu cầu phía Supabase

Địa chỉ `<web>/reset-password` phải nằm trong Redirect URLs (với GitHub Pages: `https://huynguyen030704.github.io/Slotwise/**`). Chi tiết ở `docs/supabase-setup.md` mục 3.

## Giới hạn

- Liên kết chỉ hoạt động trên **cùng trình duyệt** đã bấm "Quên mật khẩu?" (đặc điểm của PKCE) và chỉ dùng được một lần.
- Thư gửi bằng dịch vụ mặc định của Supabase bị giới hạn vài thư mỗi giờ; cần SMTP riêng trước khi mở cho nhiều người.
- Màn đổi mật khẩu khi đã đăng nhập (không qua thư) chưa có.
- Luồng trên điện thoại (liên kết sâu `slotwise://reset-password`) đã viết nhưng **chưa thử trên thiết bị thật**; bản web đã thử đến bước gửi yêu cầu và màn báo liên kết không dùng được, còn bước nhận thư thật và đổi mật khẩu chưa thử với tài khoản thật.

## Kiểm thử

`AuthForm.test.js` (hiện nút chỉ ở tab Đăng nhập, ô email chặn email sai, gửi đến địa chỉ đã cắt khoảng trắng, báo lỗi, quay lại), `ResetPasswordScreen.test.js` (chờ phiên, không có phiên, kiểm tra mật khẩu, lưu thành công, lỗi từ máy chủ), `authErrors.test.js`.
