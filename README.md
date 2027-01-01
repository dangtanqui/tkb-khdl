# Lịch học Thạc sĩ KHDL

Trang lịch học dùng chung cho lớp cao học Khoa học Dữ liệu, ĐH Quy Nhơn.

- **Thành viên:** đăng nhập bằng email trường, không cần mật khẩu. Vào để xem lịch 2 tuần tới, lịch từng học kỳ, thông báo đổi lịch và tài liệu.
- **Admin:** đăng nhập bằng email admin và mật khẩu. Admin đổi buổi học sang online hoặc nghỉ, thêm buổi học bù, đăng thông báo và thêm link tài liệu. Cả lớp thấy thay đổi ngay.
- **Cả lớp:** bảng tin, chat, bình chọn, rủ nhau, báo vắng, chia sẻ đề cũ và code.

## Cấu trúc

| File | Nội dung |
|---|---|
| `index.html` | Khung trang |
| `css/style.css` | Giao diện |
| `js/data.js` | Lịch gốc, danh sách môn, danh sách lớp (đã băm) |
| `js/app.js` | Logic: đăng nhập, lịch, tài liệu, quản lý |
| `js/config.js` | Cấu hình Firebase |
| `firestore.rules` | Quyền đọc và ghi dữ liệu |
| `js/vendor/` | Thư viện cho blog, chỉ tải khi mở blog: marked 15.0.12 (MIT), DOMPurify 3.5.3 (Apache-2.0/MPL-2.0) |
| `so_do_lop_hoc.jpg` | Sơ đồ các tòa giảng đường, hiện ở tab "Sơ đồ trường" |
| `manifest.webmanifest`, `sw.js`, `icons/` | Cài trang lên điện thoại như ứng dụng (PWA) |

## 1. Xem thử trên máy

Mở `index.html` bằng trình duyệt. Khi chưa cấu hình Firebase, trang chạy ở **chế độ thử**: mọi thay đổi chỉ lưu trên máy bạn. Trong chế độ này, đăng nhập admin bằng mật khẩu bất kỳ.

## 2. Bật dữ liệu chung bằng Firebase (miễn phí, khoảng 10 phút)

1. Vào https://console.firebase.google.com, bấm **Create a project**, đặt tên (ví dụ `tkb-khdl`). Có thể tắt Google Analytics.
2. **Build → Firestore Database → Create database**. Chọn vị trí `asia-southeast1 (Singapore)` và **production mode**.
3. Trong Firestore, mở tab **Rules**, xóa hết nội dung cũ, dán toàn bộ nội dung file `firestore.rules`, rồi bấm **Publish**.
4. **Build → Authentication → Get started → Sign-in method**: bật **Email/Password**.
5. **Authentication → Users → Add user**:
   - Email: `qui8292548012@hv.qnu.edu.vn`
   - Mật khẩu: tự đặt, dài ít nhất 12 ký tự, không dùng lại ở nơi khác. Không ghi mật khẩu vào file nào trong repo, vì repo công khai.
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

- **Đổi một buổi** (online, nghỉ, giờ bắt đầu, đổi phòng, ghi chú; giờ kết thúc giữ theo lịch gốc): vào tab học kỳ rồi bấm vào ô của buổi đó, hoặc bấm **Sửa** ở tab "2 tuần tới". Tích **Áp dụng cho cả cuối tuần** để báo cả cuối tuần nghỉ hoặc học online.
- **Học bù:** bấm vào một ô trống trong lịch, hoặc vào tab **Quản lý → Thêm buổi học bù** (mọi ngày từ thứ 2 đến chủ nhật, chọn được buổi bị thay để tự chuyển thành Nghỉ). Thành viên cũng thêm được.
- **Thông báo:** tab **Quản lý → Đăng thông báo**. 3 thông báo mới nhất hiện ở đầu tab "2 tuần tới".
- **Tài liệu:** tab **Môn học & tài liệu**. Thêm tài liệu ở cuối thẻ mỗi môn. Bấm ✎ để sửa tên hoặc link, bấm × để xóa.
- **Link Drive và link học online của môn:** trong thẻ môn, mở **Link thư mục Drive và link học online của môn**. Link online cũng sửa được trong hộp sửa buổi học. Mọi buổi online của môn dùng chung một link.
- **Lịch thi, hạn nộp:** tab **Lịch thi & hạn nộp**, hoặc trong trang riêng của môn. Cả lớp thấy đếm ngược ở tab "2 tuần tới".
- **Điểm danh:** nút **Điểm danh** hiện trên thẻ buổi học từ 3 giờ trước giờ học. Người đã tự báo vắng được bỏ tích sẵn.
- **Nhóm Zalo:** tab **Thành viên → Thêm nhóm Zalo**.
- **Sổ quỹ lớp:** tab **Chia tiền → Sổ quỹ lớp**. Ai cũng ghi được khoản thu, khoản chi; chỉ admin sửa, xóa được. Ở mỗi khoản thu, nút **Ghi số đã nhận vào sổ quỹ** chuyển tiền đã thu sang sổ; bấm lại lần nữa là cập nhật, không bị cộng hai lần.
- **Menu:** 5 nhóm, khai báo ở `GROUPS` trong `js/app.js`. Trang mới thì thêm vào `TABS` và một nhóm.
- **Lịch sử:** tab **Quản lý → Lịch sử**, chỉ admin xem: ai vào trang, ai thêm, sửa (có giá trị trước → sau), xóa gì. Không ai sửa, xóa được lịch sử. Thành viên không có mật khẩu nên tên là email họ đã nhập.
- **Góp ý:** tab **Quản lý → Góp ý**. Admin đổi trạng thái và trả lời. Hòm thư ẩn danh bật ở **Tính năng**; không lưu tên, chỉ lưu ngày gửi.
- **Blog:** tab **Học tập → Blog**, viết bằng Markdown hoặc tải file `.md`. Mặc định chỉ admin thấy; bật ở **Tính năng** thì cả lớp đọc và viết.
- **Trực nhật, Album kỷ niệm:** bật ở **Quản lý → Tính năng** (mặc định tắt). Trực nhật: admin bấm **Chia các ngày còn trống**, trang ưu tiên người trực ít nhất và bỏ qua người đã báo vắng. Thành viên thêm được người trực cho ngày sắp tới; admin bấm **Đổi người** để chốt lại. Album: ai cũng thêm ảnh, chỉ admin xóa.
- **Phim:** tab **Phim**, mặc định chỉ admin thấy. Nút **Áp dụng tóm tắt Marvel** thay tóm tắt các phim Marvel bằng bản viết sẵn (`js/marvel-tomtat.txt`); viết thêm phim mới vào file đó thì dời ngày `MARVEL_SUM_TO`, viết lại bản mới thì tăng `MARVEL_SUM_V` trong `js/data.js`. Bấm vào phim để mở trang riêng. Tóm tắt và giải đáp viết bằng Markdown; link ảnh đứng riêng một dòng tự hiện thành ảnh (không cần đuôi `.jpg`; link của trang web thì vẫn là link). Poster và mục **Diễn viên** (ảnh người đóng cạnh ảnh nhân vật, tên thật, vai, phim khác) của phim Marvel lấy từ `js/marvel-anh.json`, khớp theo tên phim nên đổi tên phim là mất; ảnh nằm ở trang nguồn (Wikipedia, Wikimedia Commons, TVMaze), không lưu trong repo. Nút **Danh sách Marvel** thêm sẵn phim MCU (danh sách nằm ở `MARVEL` trong `js/data.js`, ngày chiếu ở Mỹ). Nút **Cho lớp bình chọn** tạo bình chọn từ các phim đã chọn. Muốn cả lớp xem: **Quản lý → Tính năng → Cho cả lớp xem trang Phim**.
- **Bình chọn, đăng ký đề tài, chia nhóm:** tab **Bình chọn → Tạo bình chọn** (thành viên cũng tạo được). Đặt "Tối đa mỗi lựa chọn" (ví dụ 3) để giới hạn số người mỗi đề tài hoặc mỗi nhóm; ai chọn trước giữ chỗ trước.
- **Thư mục Drive chung của lớp** (nơi cả lớp tải ảnh slide, file lên): tab **Quản lý → Thư mục Drive chung của lớp**. Nhớ chia sẻ thư mục cho cả lớp quyền Người chỉnh sửa.
- **Số Zalo của các bạn:** tab **Thành viên → Nhập số Zalo cho các bạn**, điền cả lớp trong một lần.
- **Sinh nhật:** tab **Quản lý → Tính năng**, bật hoặc tắt.
- **Thông báo:** tab **Quản lý → Đăng thông báo**. Thông báo hiện ở chuông, ở Bảng tin, và bật lên 1 lần khi mỗi bạn mở trang.
- **Chuông:** gom thông báo, bài bảng tin, bình chọn, lời rủ, khoản thu, hạn nộp, tài liệu mới, đổi lịch trong 30 ngày. Mỗi mục có nút đánh dấu đã đọc hoặc chưa đọc.
- **Bảng tin:** tin mới có viền xanh. Rời trang Bảng tin (sang tab khác, F5, đóng trang) thì các tin vừa xem tự thành đã đọc; đang xem thì vẫn giữ viền để biết tin nào mới. Mỗi tin cũng có nút đánh dấu đã đọc / chưa đọc.
- **Bảng tin, chat:** admin thấy nút **Xóa** ở mọi bài và mọi tin nhắn để dọn nội dung không phù hợp, và nút **Ghim lên đầu** ở mọi bài Bảng tin (quy chế, mẫu đơn, lịch thi…).
- **Đồ mình tạo:** bình chọn, lời rủ, bài bảng tin, khoản thu… lưu theo người tạo, nên đăng nhập admin hay "Xem như thành viên" đều sửa, xóa được. Riêng thông báo, lịch thi, ghim tin cần đã đăng nhập admin bằng mật khẩu (kể cả khi đang "Xem như thành viên").
- **Xem như thành viên:** nút ở góc trên, để xem trang đúng như các bạn trong lớp thấy. Bấm **Trở về admin** để sửa tiếp.
- **Khôi phục:** mở lại buổi đã đổi rồi bấm **Khôi phục lịch gốc**.

Khi trường ra thời khóa biểu chính thức cho HK2, HK3, HK4, hãy sửa các dòng `rows` trong `js/data.js`.

## 5. Thêm người vào danh sách lớp

Cách nhanh: admin vào tab **Thành viên**, nhập email trường và tên gọi. Người đó đăng nhập được ngay, không cần sửa code. Admin có nút **Xóa khỏi lớp**. Người bị xóa sẽ tự bị đăng xuất.

Mỗi người tự sửa **hồ sơ** của mình (tên gọi, ảnh đại diện, số Zalo) bằng cách bấm vào ảnh của mình ở góc trên. Chưa có ảnh thì hiện 2 chữ cái đầu của tên. Mỗi người cũng tự:

- **báo vắng** trên thẻ buổi học, thêm **ảnh slide/ghi chép** theo buổi;
- **cập nhật buổi học sắp tới** (bấm Sửa trên thẻ buổi học: online, nghỉ, giờ bắt đầu, phòng, ghi chú lời cô dặn). Cả lớp thấy "Cập nhật bởi …", admin bấm **Khôi phục lịch gốc** để bỏ. Thay đổi mới nhất (của admin hay thành viên) được dùng;
- **thêm tài liệu** cho từng môn (nên tải lên thư mục Drive chung của lớp), **thêm lịch thi, hạn nộp**;
- chia sẻ **đề cũ, kinh nghiệm** và **code, notebook** (Colab, GitHub, Kaggle) trong trang môn;
- **hỏi đáp theo môn**, viết **tóm tắt buổi học**, **ghép nhóm** tiểu luận, **mượn đồ**, quay **vòng quay may mắn**, **tìm kiếm** toàn trang, **góp ý** cho trang web;
- **đăng thông báo** và **thêm buổi học bù** ở tab Quản lý (cả lớp thấy tên người đăng);
- **đăng tin** lên Bảng tin (chữ, tối đa 4 ảnh, link file Drive), **chat** với cả lớp (sửa, xóa được tin của mình);
- **tạo bình chọn**, **rủ nhau** (ăn trưa, đặt nước, đi chung xe…), chọn môn tự chọn (cả lớp thấy ai chọn gì);
- **chia tiền**: tạo khoản thu (quỹ lớp, đặt nước…), kèm mã QR và số tài khoản. Người đóng bấm "Mình đã chuyển", người thu bấm "Xác nhận đã nhận".

## Dữ liệu lưu ở đâu

| Nơi lưu | Nội dung |
|---|---|
| `khdl/state` (chỉ admin ghi) | Đổi lịch, tài liệu, link môn, thông báo, tin ghim, thư mục Drive chung, thành viên, nhóm Zalo, lịch thi, điểm danh, bật/tắt tính năng |
| `profiles/{mã băm email}` (mỗi người một tài liệu) | Hồ sơ, Zalo, sinh nhật, môn tự chọn, báo vắng, phiếu bình chọn, bình chọn tự tạo, lời rủ, ghi chép, đề cũ, code, khoản thu, đã chuyển tiền, mã QR và số tài khoản, tài liệu, lịch thi/hạn nộp và cập nhật buổi học do thành viên thêm, thông báo đã đọc, đã đọc chat, bài đã nộp |
| `news/{id}` | Bài bảng tin (ảnh nén lưu trong bài). Trang chỉ tải 40 bài mới nhất |
| `chat/{id}` | Tin nhắn. Trang chỉ tải 80 tin mới nhất |
| `fund/{id}` | Sổ quỹ lớp. Ai cũng thêm được, chỉ admin sửa, xóa |
| `logs/{id}` | Lịch sử thao tác. Chỉ thêm, chỉ admin đọc |
| `feedback/{id}`, `anon/{id}` | Góp ý trang web; hòm thư ẩn danh (chỉ admin đọc) |
| `blog/{id}`, `blogimg/{id}` | Bài blog và ảnh trong bài |
| `receipts/{id}` | Ảnh hóa đơn của sổ quỹ, chỉ tải khi bấm xem |
| `album/{id}` | Ảnh kỷ niệm. Chỉ đọc, ghi được khi admin bật; chỉ admin xóa |
| `movies/{id}` | Phim, tóm tắt, thắc mắc và giải đáp. Chỉ admin ghi; khi chưa bật cho cả lớp thì chỉ admin đọc |
| Trình duyệt của từng máy | Chỉ còn: đang đăng nhập email nào, giao diện sáng hay tối, email lần trước (để điền sẵn), đã bấm "Để sau" ở banner cài ứng dụng. Mấy thứ này thuộc về từng máy nên để trên máy là đúng |

Gom phần của mỗi người vào một tài liệu để mỗi lần mở trang chỉ đọc khoảng 15 hồ sơ, cộng bảng tin và chat, gói Firebase miễn phí (50.000 lượt đọc mỗi ngày) vẫn dư cho một lớp.

**Vì sao không lưu file PDF, Word:** Firebase Storage không còn miễn phí cho dự án mới. Ảnh thì trang nén lại và lưu thẳng trong bài; file thì tải lên Google Drive rồi dán link.

Danh sách lớp lưu dưới dạng mã băm SHA-256 của email, để email của các bạn không bị lộ. Muốn thêm thẳng vào danh sách gốc trong code, mở Console của trình duyệt (F12) và chạy:

```js
crypto.subtle.digest("SHA-256", new TextEncoder().encode("email@hv.qnu.edu.vn".toLowerCase()))
  .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("")))
```

Sau đó thêm một dòng `"mã_băm": "Tên",` vào `ROSTER` trong `js/data.js`.

## 6. Mức độ bảo mật

- **Quyền sửa lịch được bảo vệ thật.** Chỉ tài khoản admin đăng nhập Firebase mới ghi được dữ liệu, vì `firestore.rules` kiểm tra điều này trên máy chủ. Mật khẩu admin không nằm trong mã nguồn. Đổi mật khẩu: Firebase → Authentication → Users → dấu ba chấm ở dòng admin → **Reset password**, rồi làm theo email gửi tới hộp thư trường. Nếu không nhận được email thì xóa tài khoản đó và bấm **Add user** tạo lại đúng email cũ với mật khẩu mới (dữ liệu của lớp không bị ảnh hưởng).
- **`apiKey` trong `js/config.js` không phải mật khẩu.** Trang web nào dùng Firebase cũng phải gửi key này tới trình duyệt, nên không giấu hay mã hóa được. Cách bảo vệ là giới hạn nơi được dùng key: https://console.cloud.google.com/apis/credentials → chọn project `tkb-khdl` → bấm vào key → **Application restrictions: Websites**, thêm `https://dangtanqui.github.io/*`, `https://tkb-khdl.firebaseapp.com/*` và `http://localhost/*`.
- **Sổ quỹ:** quyền sửa, xóa được bảo vệ thật trên máy chủ. Thành viên không có mật khẩu nên tên ở "Ghi bởi" là do trang tự điền; riêng dòng mang tên admin thì chắc chắn do admin ghi.
- **Màn hình nhập email của thành viên chỉ để lọc nhẹ.** Đây là trang tĩnh, người rành kỹ thuật có thể đọc mã nguồn và bỏ qua bước này. Đừng đưa lên trang thông tin cần giữ kín. Link tài liệu nên để quyền Drive là "Người có đường liên kết".
- **Hồ sơ, báo vắng, bảng tin, chat** không cần mật khẩu để lưu, vì thành viên không có mật khẩu. Người rành kỹ thuật có thể sửa hoặc xóa thay người khác. `firestore.rules` chỉ cho lưu đúng các trường cần thiết (ảnh JPEG nhỏ, số Zalo 9–11 chữ số, tên tối đa 40 ký tự, tin nhắn tối đa 1.000 ký tự). Điểm danh, lịch và thông báo của admin thì được bảo vệ thật.
- **Bảng tin và chat** đọc được bởi bất kỳ ai biết cách đọc dữ liệu Firestore. Đừng đăng giấy tờ có số CCCD, số tài khoản hay thông tin riêng tư.
- **Số Zalo** đọc được bởi bất kỳ ai biết cách đọc dữ liệu Firestore của trang, không chỉ người trong lớp. Trang đã ghi rõ điều này trong hộp sửa hồ sơ để mỗi người tự quyết định có điền hay không.

## 7. Cài lên điện thoại

Trang là PWA: trên Android hoặc máy tính (Chrome, Edge), đầu trang có banner **Cài lên màn hình chính**. Trên iPhone: Safari → Chia sẻ → **Thêm vào MH chính**. Sau khi cài, trang mở như ứng dụng và vẫn xem được lịch đã tải khi mạng yếu.
