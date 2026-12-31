# Lịch học Thạc sĩ KHDL

Trang lịch học dùng chung cho lớp cao học Khoa học Dữ liệu, ĐH Quy Nhơn.

- **Thành viên:** đăng nhập bằng email trường, không cần mật khẩu. Vào để xem lịch 2 tuần tới, lịch từng học kỳ, thông báo đổi lịch và tài liệu.
- **Admin:** đăng nhập bằng email admin và mật khẩu. Admin đổi buổi học sang online hoặc nghỉ, thêm buổi học bù, đăng thông báo và thêm link tài liệu. Cả lớp thấy thay đổi ngay.

## Cấu trúc

| File | Nội dung |
|---|---|
| `index.html` | Khung trang |
| `css/style.css` | Giao diện |
| `js/data.js` | Lịch gốc, danh sách môn, danh sách lớp (đã băm) |
| `js/app.js` | Logic: đăng nhập, lịch, tài liệu, quản lý |
| `js/config.js` | Cấu hình Firebase |
| `firestore.rules` | Quyền đọc và ghi dữ liệu |
| `so_do_lop_hoc.jpg` | Sơ đồ các tòa giảng đường, hiện ở tab "Sơ đồ trường" |

## 1. Xem thử trên máy

Mở `index.html` bằng trình duyệt. Khi chưa cấu hình Firebase, trang chạy ở **chế độ thử**: mọi thay đổi chỉ lưu trên máy bạn. Trong chế độ này, mật khẩu admin là `123456`.

## 2. Bật dữ liệu chung bằng Firebase (miễn phí, khoảng 10 phút)

1. Vào https://console.firebase.google.com, bấm **Create a project**, đặt tên (ví dụ `tkb-khdl`). Có thể tắt Google Analytics.
2. **Build → Firestore Database → Create database**. Chọn vị trí `asia-southeast1 (Singapore)` và **production mode**.
3. Trong Firestore, mở tab **Rules**, xóa hết nội dung cũ, dán toàn bộ nội dung file `firestore.rules`, rồi bấm **Publish**.
4. **Build → Authentication → Get started → Sign-in method**: bật **Email/Password**.
5. **Authentication → Users → Add user**:
   - Email: `qui8292548012@hv.qnu.edu.vn`
   - Mật khẩu: `123456`
6. Bấm bánh răng **Project settings**. Ở mục **Your apps**, bấm biểu tượng web `</>` để đăng ký app. Firebase sẽ hiện một đoạn `firebaseConfig`. Chép phần `{ apiKey: ..., appId: ... }` vào `js/config.js`, sau `window.FIREBASE_CONFIG =`. Lưu ý: phải là `window.FIREBASE_CONFIG = {...}`, không phải `const firebaseConfig = {...}` như Firebase hiện ra, nếu không trang sẽ vẫn ở chế độ thử.
7. Sau khi có link GitHub Pages (bước 3 bên dưới), vào **Authentication → Settings → Authorized domains**, thêm `<username>.github.io`.

Gói miễn phí của Firebase dư sức cho một lớp vài chục người.

## 3. Đưa lên GitHub Pages

```powershell
cd d:\personal\tkb-khdl
git init
git add .
git commit -m "Lịch học Thạc sĩ KHDL"
git branch -M main
git remote add origin https://github.com/<username>/tkb-khdl.git
git push -u origin main
```

Trên GitHub, mở **Settings → Pages**, chọn **Branch: main**, thư mục **/(root)**, rồi bấm **Save**. Khoảng 1 phút sau, trang có ở địa chỉ `https://<username>.github.io/tkb-khdl/`.

## 4. Admin dùng thế nào

- **Đổi một buổi** (online, nghỉ, đổi phòng, ghi chú): vào tab học kỳ rồi bấm vào ô của buổi đó, hoặc bấm **Sửa** ở tab "2 tuần tới". Tích **Áp dụng cho cả cuối tuần** để báo cả cuối tuần nghỉ hoặc học online.
- **Học bù:** bấm vào một ô trống trong lịch, hoặc vào tab **Quản lý → Thêm buổi học bù**.
- **Thông báo:** tab **Quản lý → Đăng thông báo**. 3 thông báo mới nhất hiện ở đầu tab "2 tuần tới".
- **Link của từng môn:** tab **Tài liệu → Sửa link của môn**. Mỗi môn có 1 thư mục Google Drive và 1 link học online (Meet). Link online cũng sửa được ngay trong hộp sửa buổi học. Đổi ở đâu thì mọi buổi online của môn đó đều dùng link mới.
- **Tài liệu lẻ:** **Quản lý → Thêm tài liệu lẻ cho môn học**, hoặc thêm trong thẻ của từng môn.
- **Thông báo mới:** chuông góc trên có số đỏ. Lần đầu mở trang sau khi có thông báo mới, thông báo sẽ tự bật lên.
- **Xem như thành viên:** nút ở góc trên, để xem trang đúng như các bạn trong lớp thấy. Bấm **Trở về admin** để sửa tiếp. Link thư mục Drive chung và link Google Meet mặc định cho các buổi online thì nhập ở tab **Quản lý**.
- **Khôi phục:** mở lại buổi đã đổi rồi bấm **Khôi phục lịch gốc**.

Khi trường ra thời khóa biểu chính thức cho HK2, HK3, HK4, hãy sửa các dòng `rows` trong `js/data.js`.

## 5. Thêm người vào danh sách lớp

Cách nhanh: admin vào tab **Thành viên**, nhập email trường và tên gọi. Người đó đăng nhập được ngay, không cần sửa code. Mỗi thẻ thành viên có nút **Sửa tên** và **Xóa**. Người bị xóa sẽ tự bị đăng xuất.

Mỗi người tự đổi ảnh đại diện bằng cách bấm vào ảnh của mình. Chưa có ảnh thì hiện 2 chữ cái đầu của tên.

Danh sách lớp lưu dưới dạng mã băm SHA-256 của email, để email của các bạn không bị lộ. Muốn thêm thẳng vào danh sách gốc trong code, mở Console của trình duyệt (F12) và chạy:

```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("email@hv.qnu.edu.vn".toLowerCase()))
  .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")))
```

Sau đó thêm một dòng `"mã_băm": "Tên",` vào `ROSTER` trong `js/data.js`.

## 6. Mức độ bảo mật

- **Quyền sửa lịch được bảo vệ thật.** Chỉ tài khoản admin đăng nhập Firebase mới ghi được dữ liệu, vì `firestore.rules` kiểm tra điều này trên máy chủ. Mật khẩu admin không nằm trong mã nguồn.
- **Màn hình nhập email của thành viên chỉ để lọc nhẹ.** Đây là trang tĩnh, người rành kỹ thuật có thể đọc mã nguồn và bỏ qua bước này. Đừng đưa lên trang thông tin cần giữ kín. Link tài liệu nên để quyền Drive là "Người có đường liên kết".
- **Ảnh đại diện** không cần mật khẩu để lưu, vì thành viên không có mật khẩu. Người rành kỹ thuật có thể đổi ảnh của người khác. Với một lớp nhỏ thì chấp nhận được. `firestore.rules` chỉ cho lưu ảnh JPEG nhỏ.
- Mật khẩu `123456` rất dễ đoán. Nếu sau này muốn đổi, vào Firebase → Authentication → Users.
