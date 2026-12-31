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
| `manifest.webmanifest`, `sw.js`, `icons/` | Cài trang lên điện thoại như ứng dụng (PWA) |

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
- **Tài liệu:** tab **Môn học & tài liệu**. Thêm tài liệu ở cuối thẻ mỗi môn. Bấm ✎ để sửa tên hoặc link, bấm × để xóa.
- **Link Drive và link học online của môn:** trong thẻ môn, mở **Link thư mục Drive và link học online của môn**. Link online cũng sửa được trong hộp sửa buổi học. Mọi buổi online của môn dùng chung một link.
- **Lịch thi, hạn nộp:** tab **Lịch thi & hạn nộp**, hoặc trong trang riêng của môn. Cả lớp thấy đếm ngược ở tab "2 tuần tới".
- **Điểm danh:** nút **Điểm danh** hiện trên thẻ buổi học từ 3 giờ trước giờ học. Người đã tự báo vắng được bỏ tích sẵn.
- **Nhóm Zalo:** tab **Thành viên → Thêm nhóm Zalo**.
- **Bình chọn, đăng ký đề tài, chia nhóm:** tab **Bình chọn → Tạo bình chọn**. Đặt "Tối đa mỗi lựa chọn" (ví dụ 3) để giới hạn số người mỗi đề tài hoặc mỗi nhóm; ai chọn trước giữ chỗ trước.
- **Sinh nhật:** tab **Quản lý → Tính năng**, bật hoặc tắt.
- **Thông báo mới:** chuông góc trên có số đỏ. Lần đầu mở trang sau khi có thông báo mới, thông báo sẽ tự bật lên.
- **Xem như thành viên:** nút ở góc trên, để xem trang đúng như các bạn trong lớp thấy. Bấm **Trở về admin** để sửa tiếp.
- **Khôi phục:** mở lại buổi đã đổi rồi bấm **Khôi phục lịch gốc**.

Khi trường ra thời khóa biểu chính thức cho HK2, HK3, HK4, hãy sửa các dòng `rows` trong `js/data.js`.

## 5. Thêm người vào danh sách lớp

Cách nhanh: admin vào tab **Thành viên**, nhập email trường và tên gọi. Người đó đăng nhập được ngay, không cần sửa code. Admin có nút **Xóa khỏi lớp**. Người bị xóa sẽ tự bị đăng xuất.

Mỗi người tự sửa **hồ sơ** của mình (tên gọi, ảnh đại diện, số Zalo) bằng cách bấm vào ảnh của mình ở góc trên. Chưa có ảnh thì hiện 2 chữ cái đầu của tên. Mỗi người cũng tự **báo vắng** trên thẻ buổi học, thêm **ảnh slide/ghi chép** theo buổi, chia sẻ **đề cũ và kinh nghiệm** trong trang môn, **rủ nhau** (ăn trưa, đặt nước, đi chung xe…) và chọn môn tự chọn (cả lớp thấy ai chọn gì).

Tất cả phần này lưu trong `profiles/{mã băm email}`, mỗi người một tài liệu, để mỗi lần mở trang chỉ đọc khoảng 15 tài liệu và gói Firebase miễn phí luôn đủ.

Danh sách lớp lưu dưới dạng mã băm SHA-256 của email, để email của các bạn không bị lộ. Muốn thêm thẳng vào danh sách gốc trong code, mở Console của trình duyệt (F12) và chạy:

```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("email@hv.qnu.edu.vn".toLowerCase()))
  .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")))
```

Sau đó thêm một dòng `"mã_băm": "Tên",` vào `ROSTER` trong `js/data.js`.

## 6. Mức độ bảo mật

- **Quyền sửa lịch được bảo vệ thật.** Chỉ tài khoản admin đăng nhập Firebase mới ghi được dữ liệu, vì `firestore.rules` kiểm tra điều này trên máy chủ. Mật khẩu admin không nằm trong mã nguồn.
- **Màn hình nhập email của thành viên chỉ để lọc nhẹ.** Đây là trang tĩnh, người rành kỹ thuật có thể đọc mã nguồn và bỏ qua bước này. Đừng đưa lên trang thông tin cần giữ kín. Link tài liệu nên để quyền Drive là "Người có đường liên kết".
- **Hồ sơ và báo vắng** không cần mật khẩu để lưu, vì thành viên không có mật khẩu. Người rành kỹ thuật có thể sửa hồ sơ hoặc báo vắng thay người khác. `firestore.rules` chỉ cho lưu đúng các trường cần thiết (ảnh JPEG nhỏ, số Zalo 9–11 chữ số, tên tối đa 40 ký tự). Điểm danh của admin thì được bảo vệ thật.
- **Số Zalo** đọc được bởi bất kỳ ai biết cách đọc dữ liệu Firestore của trang, không chỉ người trong lớp. Trang đã ghi rõ điều này trong hộp sửa hồ sơ để mỗi người tự quyết định có điền hay không.

## 7. Cài lên điện thoại

Trang là PWA: trên Android hoặc máy tính (Chrome, Edge), cuối trang có nút **Cài lên màn hình chính**. Trên iPhone: Safari → Chia sẻ → **Thêm vào MH chính**. Sau khi cài, trang mở như ứng dụng và vẫn xem được lịch đã tải khi mạng yếu.
- Mật khẩu `123456` rất dễ đoán. Nếu sau này muốn đổi, vào Firebase → Authentication → Users.
