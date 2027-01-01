/* Dữ liệu lịch gốc. Admin không cần sửa file này: mọi thay đổi (nghỉ, online, học bù)
   được làm ngay trên web và lưu vào Firebase. Chỉ sửa file này khi trường ra TKB chính thức mới. */
(function () {
  const SLOTS = [
    { d: 0, day: "Thứ 6", part: "Tối", time: "18:00 – 22:15", sh: 18, sm: 0, eh: 22, em: 15 },
    { d: 1, day: "Thứ 7", part: "Sáng", time: "7:00 – 11:30", sh: 7, sm: 0, eh: 11, em: 30 },
    { d: 1, day: "Thứ 7", part: "Chiều", time: "13:00 – 16:45", sh: 13, sm: 0, eh: 16, em: 45 },
    { d: 1, day: "Thứ 7", part: "Tối", time: "18:00 – 22:15", sh: 18, sm: 0, eh: 22, em: 15 },
    { d: 2, day: "Chủ nhật", part: "Sáng", time: "7:00 – 11:30", sh: 7, sm: 0, eh: 11, em: 30 },
    { d: 2, day: "Chủ nhật", part: "Chiều", time: "13:00 – 16:45", sh: 13, sm: 0, eh: 16, em: 45 }
  ];
  /* 6 buổi trên là lịch cuối tuần thường lệ (6 cột của bảng). Từ số 6 trở đi là các buổi còn lại trong tuần, chỉ dùng khi học bù.
     Tuần tính từ thứ 2 đến chủ nhật, d = số ngày so với thứ 6. Số thứ tự nằm trong mã buổi đã lưu: chỉ thêm vào cuối, không đổi chỗ. */
  const PART = { "Sáng": SLOTS[1], "Chiều": SLOTS[2], "Tối": SLOTS[3] };
  const extraSlot = (d, day, part) => SLOTS.push(Object.assign({}, PART[part], { d, day, part }));
  ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5"].forEach((day, i) => ["Sáng", "Chiều", "Tối"].forEach(p => extraSlot(i - 4, day, p)));
  extraSlot(0, "Thứ 6", "Sáng"); extraSlot(0, "Thứ 6", "Chiều"); extraSlot(2, "Chủ nhật", "Tối");

  const C = {
    triet: { n: "Triết học", h: 215, gv: "TS. Nguyễn Thị Ngọc Thuỳ", dif: 2, room: "A3.206" },
    ppso: { n: "Phương pháp số cho đại số tuyến tính", h: 18, gv: "TS. Nguyễn Văn Vũ", dif: 4, room: "A7.309" },
    laptrinh: { n: "Lập trình cho khoa học dữ liệu", h: 140, gv: "TS. Hồ Văn Lâm", dif: 2, room: "A7.309" },
    hocmay: { n: "Học máy và khai phá dữ liệu", h: 295, gv: "TS. Lê Xuân Vinh", dif: 4, room: "" },
    thongke: { n: "Thống kê ứng dụng", h: 95, gv: "TS. Nguyễn Đăng Thiên Thư", dif: 3, room: "A7.309" },
    toiuu: { n: "Lý thuyết tối ưu", h: 352, dif: 5, desc: "Hàm lồi, gradient descent, KKT" },
    trucquan: { n: "Trực quan hóa dữ liệu", h: 190, dif: 2, desc: "Biểu đồ, dashboard" },
    hocsau: { n: "Học sâu và ứng dụng", h: 262, dif: 4, desc: "CNN, RNN, Transformer" },
    massive: { n: "Khai phá tập dữ liệu lớn", h: 38, dif: 4, desc: "Spark, MapReduce, LSH" },
    chuyennganh: { n: "Phân tích dữ liệu khoa học chuyên ngành", h: 168, dif: 3, desc: "Áp dụng theo hướng chuyên sâu" },
    thuctap: { n: "Thực tập theo dự án", h: 38, dif: 3 },
    dean: { n: "Đề án tốt nghiệp", h: 262, dif: 4 }
  };

  /* Xếp theo thứ tự nên học: môn là nền cho môn khác đứng trước */
  const ELECTIVES = [
    ["csdl", "Cơ sở dữ liệu và hệ thống thông tin", "Ứng dụng / CNTT", 2, 230, "Nền tảng lưu trữ và truy vấn dữ liệu, cần cho nhiều môn sau."],
    ["gts", "Giải tích số", "Toán / Thống kê", 4, 58, "Học tiếp nối Phương pháp số cho ĐSTT khi kiến thức còn mới."],
    ["qtnn", "Quá trình ngẫu nhiên", "Toán / Thống kê", 5, 330, "Nền xác suất cho Chuỗi thời gian và Lý thuyết dự báo."],
    ["mhtkpy", "Mô hình thống kê với Python", "Toán / Thống kê", 3, 120, "Tiếp nối Thống kê ứng dụng, thực hành bằng Python."],
    ["tkr", "Phân tích thống kê với R", "Toán / Thống kê", 3, 280, "Nội dung gần với môn bản Python nhưng dùng R. Thường chỉ cần chọn một trong hai."],
    ["dubao", "Lý thuyết dự báo", "Toán / Thống kê", 3, 180, "Phần lý thuyết của dự báo, nên học trước hoặc cùng lúc với Chuỗi thời gian."],
    ["chuoitg", "Phân tích và dự báo chuỗi thời gian", "Ứng dụng / CNTT", 3, 8, "Dùng kiến thức của Quá trình ngẫu nhiên và mô hình thống kê."],
    ["cloud", "Điện toán đám mây và ứng dụng", "Ứng dụng / CNTT", 3, 205, "Hạ tầng để chạy dữ liệu lớn. Nên học trước môn IoT."],
    ["iot", "Quản lý dữ liệu lớn trong IoT", "Ứng dụng / CNTT", 3, 45, "Cần biết điện toán đám mây trước."],
    ["text", "Khai phá dữ liệu văn bản (NLP)", "Ứng dụng / CNTT", 3, 150, "Dùng Học sâu từ HK2, không phụ thuộc môn tự chọn khác."],
    ["crypto", "Mật mã và an toàn dữ liệu", "Toán / Thống kê", 4, 265, "Không phụ thuộc môn nào, học lúc nào cũng được."],
    ["robot", "Robot và hệ thống tự hành", "Ứng dụng / CNTT", 4, 310, "Xa trọng tâm KHDL nhất nên xếp cuối."]
  ];
  ELECTIVES.forEach(([k, n, g, dif, h, why], i) => (C[k] = { n, h, dif, grp: g, rank: i + 1, why }));

  const PRESETS = [
    { id: "canbang", n: "Cân bằng toán và ứng dụng", ks: ["gts", "qtnn", "mhtkpy", "chuoitg", "text"],
      why: "Gợi ý chung cho cả lớp, học cùng nhau sẽ dễ hơn. Giải tích số học tiếp nối Phương pháp số cho ĐSTT ở HK1. Quá trình ngẫu nhiên và Mô hình thống kê là nền cho Chuỗi thời gian, nên không cần học thêm Lý thuyết dự báo. NLP là môn gắn với AI nhiều nhất và rất hợp làm đề án tốt nghiệp." },
    { id: "ungdung", n: "Thiên ứng dụng, lập trình", ks: ["csdl", "mhtkpy", "chuoitg", "cloud", "text"],
      why: "Dành cho người muốn đi làm ngay. Bộ này ít toán, nhiều công cụ, có thêm cloud và cơ sở dữ liệu." },
    { id: "toan", n: "Thiên toán, nghiên cứu", ks: ["gts", "qtnn", "dubao", "chuoitg", "crypto"],
      why: "Dành cho người thích toán hoặc định học lên tiến sĩ. Bộ này nặng lý thuyết hơn." }
  ];

  const W = (fri, cells) => ({ type: "week", fri, cells });
  const B = (from, to, text, kind, sub) => ({ type: "band", from, to, text, kind, sub });
  const on = c => ({ c, on: 1 }), self = c => ({ c, self: 1 });
  const A3 = (a, b) => [a, a, a, b, b, b];
  const ALL = c => Array(6).fill(c);

  const SEM = [
    { id: "hk1", k: "Học kỳ 1", status: "off", start: "2026-12-01", end: "2027-04-30", range: "18/12/2026 – 25/04/2027",
      courses: ["triet", "ppso", "laptrinh", "hocmay", "thongke"],
      rows: [
        W("2026-12-18", [self("triet"), "triet", "triet", self("triet"), "triet", "triet"]),
        W("2026-12-25", [on("ppso"), "ppso", "ppso", on("laptrinh"), "laptrinh", "laptrinh"]),
        W("2027-01-01", [{ hol: "Nghỉ Tết Dương lịch" }, "ppso", "ppso", on("laptrinh"), "laptrinh", "laptrinh"]),
        W("2027-01-08", [on("ppso"), "ppso", "ppso", on("laptrinh"), "laptrinh", "laptrinh"]),
        W("2027-01-15", [on("ppso"), "ppso", "ppso", on("laptrinh"), "laptrinh", "laptrinh"]),
        B("2027-01-18", "2027-02-18", "Nghỉ Tết Nguyên Đán 2027", "hol"),
        W("2027-02-19", ALL(on("hocmay"))),
        W("2027-02-26", ALL(on("hocmay"))),
        W("2027-03-05", [null, "thongke", "thongke", null, on("thongke"), on("thongke")]),
        W("2027-03-12", [null, "thongke", "thongke", null, on("thongke"), on("thongke")]),
        W("2027-03-19", [null, "thongke", "thongke", null, on("thongke"), on("thongke")]),
        B("2027-04-12", "2027-04-25", "Thi kết thúc học phần", "exam")
      ] },
    { id: "hk2", k: "Học kỳ 2", status: "est", start: "2027-05-01", end: "2027-08-31", range: "07/05/2027 – 08/08/2027",
      courses: ["toiuu", "trucquan", "hocsau", "massive", "chuyennganh"],
      rows: [
        W("2027-05-07", A3("toiuu", "trucquan")), W("2027-05-14", A3("toiuu", "trucquan")),
        W("2027-05-21", A3("toiuu", "trucquan")), W("2027-05-28", A3("toiuu", "trucquan")),
        W("2027-06-04", A3("hocsau", "massive")), W("2027-06-11", A3("hocsau", "massive")),
        W("2027-06-18", A3("hocsau", "massive")), W("2027-06-25", A3("hocsau", "massive")),
        W("2027-07-02", ALL("chuyennganh")), W("2027-07-09", ALL("chuyennganh")),
        B("2027-07-26", "2027-08-08", "Thi kết thúc học phần (dự kiến)", "exam", "Học Tối ưu trước Học sâu vì Học sâu dùng gradient descent và các phương pháp tối ưu")
      ] },
    { id: "hk3", k: "Học kỳ 3", status: "est", start: "2027-09-01", end: "2027-12-31", range: "10/09/2027 – 12/12/2027", elective: true,
      rows: [
        W("2027-09-10", A3("TC1", "TC2")), W("2027-09-17", A3("TC1", "TC2")),
        W("2027-09-24", A3("TC1", "TC2")), W("2027-10-01", A3("TC1", "TC2")),
        W("2027-10-08", A3("TC3", "TC4")), W("2027-10-15", A3("TC3", "TC4")),
        W("2027-10-22", A3("TC3", "TC4")), W("2027-10-29", A3("TC3", "TC4")),
        W("2027-11-05", ALL("TC5")), W("2027-11-12", ALL("TC5")),
        B("2027-11-29", "2027-12-12", "Thi kết thúc học phần (dự kiến)", "exam")
      ] },
    { id: "hk4", k: "Học kỳ 4", status: "est", start: "2028-01-01", end: "2028-12-31", range: "01/2028 – 09/2028",
      courses: [], rows: [],
      milestones: [
        { when: "11/2027", what: "Chọn hướng và đăng ký đề tài đề án tốt nghiệp", why: "Nên làm từ cuối HK3 để có thời gian tìm giảng viên hướng dẫn và dữ liệu." },
        { when: "03/01 – 31/03/2028", what: "Thực tập theo dự án · 6 TC", why: "Làm dự án dữ liệu thực tế. Điểm gồm 50% đánh giá quá trình của người hướng dẫn và 50% vấn đáp trước hội đồng.", h: 38, blk: 1 },
        { when: "17/01 – 13/02/2028", what: "Nghỉ Tết Nguyên Đán 2028 (dự kiến)", why: "Mùng 1 Tết rơi vào thứ 4, ngày 26/01/2028." },
        { when: "04/2028", what: "Vấn đáp thực tập theo dự án", why: "Có thể dùng chính dự án thực tập làm nền cho đề án tốt nghiệp." },
        { when: "04 – 07/2028", what: "Thực hiện đề án tốt nghiệp · 9 TC", why: "Chương trình định hướng ứng dụng nên làm đề án, không phải luận văn nghiên cứu.", h: 262, blk: 1 },
        { when: "Trước 06/2028", what: "Có chứng chỉ ngoại ngữ bậc 4/6 (B2)", why: "Đây là điều kiện bắt buộc để được xét tốt nghiệp." },
        { when: "07/2028", what: "Nộp đề án", why: "Thời hạn chính xác theo thông báo của Phòng Đào tạo Sau đại học." },
        { when: "08/2028", what: "Bảo vệ đề án trước hội đồng" },
        { when: "09/2028", what: "Xét và nhận bằng Thạc sĩ Khoa học Dữ liệu" }
      ] }
  ];

  /* Danh sách lớp lưu dưới dạng SHA-256 của email (chữ thường), để không lộ email trong mã nguồn công khai.
     Thêm người: tính SHA-256 của email chữ thường rồi thêm một dòng "mã_băm": "Tên". */
  const ROSTER = {
    "cfdfd0539c9a03bc2907ae4ce5fcf70ce7ffc1db0c9515a8bec71c5ba6751a87": "Bình",
    "6192f00189824e5b5b7f431a9828377104fd689994a3e34a3593427631e07a99": "Chí",
    "3eea81120977d8851f47581a39f6c10bd361500be61c81316272aa0264e6950e": "Đức",
    "0c601b8eebfc6840407c65a6c9a44aef3adfdec6f113e6d134f10d1b57c6c433": "Dương",
    "50a81c7aeb8c363371aa67370eef07683d5cf8eb8e44d4736878c43f4675282a": "Lân",
    "63d4106b3a38f47e2ae0c12fc205c61d025d6210cb9dc5f8ff1421309674c10e": "Long",
    "9e4b01d40036c822065af9491e4e4d3d04e9ea37a0ad99b33f416b94104343d0": "Ly",
    "ed39ac7196126fa9e85ddcf5b3e7b5844961d92e7f07d35e45bf86607feb4385": "Như",
    "4877ce9c067a206d74fbe2a1773f56250b7d64ab580c654ffa23f65d1d3cbbf1": "Phaivan",
    "f06c4b5be3bd346049c1a67ec7fcb439251147cb70ad432d5de83b49b55c9ded": "Quí",
    "0093f96f0b6198190bec4301089432b64f352ad780169cd1ed89fcb474d2fafd": "Thảo",
    "cca0b585c4a69a9354d166378d8fdfea3f2d64794bfa6b2dbdee7331bd66e925": "Toàn",
    "91f0dc11892fd2bc102f74c9646af967990ef2ec2330eef7dac33ae34640c3d1": "Vi"
  };
  const ADMIN_HASH = "f06c4b5be3bd346049c1a67ec7fcb439251147cb70ad432d5de83b49b55c9ded";

  /* Phim Marvel Studios (MCU): tên, ngày chiếu ở Mỹ, thứ tự trong dòng thời gian (0 = chưa xếp được). Cập nhật 01/01/2027.
     Dòng thời gian theo Disney+; 3 phim từ Brand New Day đến Secret Wars Disney+ chưa xếp nên để cuối theo ngày chiếu. */
  const MARVEL = [
    ["Iron Man", "2008-05-02", 3],
    ["The Incredible Hulk", "2008-06-13", 5],
    ["Iron Man 2", "2010-05-07", 4],
    ["Thor", "2011-05-06", 6],
    ["Captain America: The First Avenger", "2011-07-22", 1],
    ["The Avengers", "2012-05-04", 7],
    ["Iron Man 3", "2013-05-03", 9],
    ["Thor: The Dark World", "2013-11-08", 8],
    ["Captain America: The Winter Soldier", "2014-04-04", 10],
    ["Guardians of the Galaxy", "2014-08-01", 11],
    ["Avengers: Age of Ultron", "2015-05-01", 13],
    ["Ant-Man", "2015-07-17", 14],
    ["Captain America: Civil War", "2016-05-06", 15],
    ["Doctor Strange", "2016-11-04", 19],
    ["Guardians of the Galaxy Vol. 2", "2017-05-05", 12],
    ["Spider-Man: Homecoming", "2017-07-07", 18],
    ["Thor: Ragnarok", "2017-11-03", 20],
    ["Black Panther", "2018-02-16", 17],
    ["Avengers: Infinity War", "2018-04-27", 22],
    ["Ant-Man and the Wasp", "2018-07-06", 21],
    ["Captain Marvel", "2019-03-08", 2],
    ["Avengers: Endgame", "2019-04-26", 23],
    ["Spider-Man: Far From Home", "2019-07-02", 25],
    ["Black Widow", "2021-07-09", 16],
    ["Shang-Chi and the Legend of the Ten Rings", "2021-09-03", 24],
    ["Eternals", "2021-11-05", 26],
    ["Spider-Man: No Way Home", "2021-12-17", 27],
    ["Doctor Strange in the Multiverse of Madness", "2022-05-06", 28],
    ["Thor: Love and Thunder", "2022-07-08", 30],
    ["Black Panther: Wakanda Forever", "2022-11-11", 29],
    ["Ant-Man and the Wasp: Quantumania", "2023-02-17", 31],
    ["Guardians of the Galaxy Vol. 3", "2023-05-05", 32],
    ["The Marvels", "2023-11-10", 33],
    ["Deadpool & Wolverine", "2024-07-26", 34],
    ["Captain America: Brave New World", "2025-02-14", 35],
    ["Thunderbolts*", "2025-05-02", 36],
    ["The Fantastic Four: First Steps", "2025-07-25", 37],
    ["Spider-Man: Brand New Day", "2026-07-31", 38],
    ["Avengers: Doomsday", "2026-12-18", 39],
    ["Avengers: Secret Wars", "2027-12-17", 40],
    ["Ghost Rider", "2028-07-28", 0],
    ["Black Panther III", "2028-12-15", 0]
  ];

  /* Phim bộ Marvel Studios: tên, ngày chiếu tập đầu, thứ tự (số lẻ = nằm sau phim lẻ có số đó, theo Disney+), số tập. Cập nhật 01/01/2027. */
  const MARVEL_TV = [
    ["WandaVision", "2021-01-15", 23.4, 9],
    ["The Falcon and the Winter Soldier", "2021-03-19", 24.1, 6],
    ["Loki · Mùa 1", "2021-06-09", 23.1, 6],
    ["What If...? · Mùa 1", "2021-08-11", 23.2, 9],
    ["Hawkeye", "2021-11-24", 28.1, 6],
    ["Moon Knight", "2022-03-30", 28.2, 6],
    ["Ms. Marvel", "2022-06-08", 29.3, 6],
    ["She-Hulk: Attorney at Law", "2022-08-18", 29.2, 9],
    ["Secret Invasion", "2023-06-21", 32.1, 6],
    ["Loki · Mùa 2", "2023-10-05", 33.1, 6],
    ["What If...? · Mùa 2", "2023-12-22", 33.2, 9],
    ["Echo", "2024-01-09", 29.1, 5],
    ["Agatha All Along", "2024-09-18", 34.1, 9],
    ["What If...? · Mùa 3", "2024-12-22", 34.2, 8],
    ["Your Friendly Neighborhood Spider-Man · Mùa 1", "2025-01-29", 0, 10],
    ["Daredevil: Born Again · Mùa 1", "2025-03-04", 34.3, 9],
    ["Ironheart", "2025-06-24", 30.1, 6],
    ["Eyes of Wakanda", "2025-08-01", 0.5, 4],
    ["Marvel Zombies", "2025-09-24", 23.3, 4],
    ["Wonder Man", "2026-01-27", 37.1, 8],
    ["Daredevil: Born Again · Mùa 2", "2026-03-24", 37.2, 8],
    ["VisionQuest", "2026-10-13", 37.3, 8],
    ["Your Friendly Neighborhood Spider-Man · Mùa 2", "2027-01-13", 0, 10]
  ];

  /* js/marvel-tomtat.txt có tóm tắt cho mọi phim ở hai danh sách trên chiếu tới ngày này. Viết thêm thì dời ngày.
     Viết lại bản mới thì tăng MARVEL_SUM_V: nút áp dụng hiện lại và thay mọi tóm tắt của bản cũ. */
  const MARVEL_SUM_V = 2;
  const MARVEL_SUM_TO = "2027-01-01";

  window.KHDL = { SLOTS, C, ELECTIVES, PRESETS, SEM, ROSTER, ADMIN_HASH, MARVEL, MARVEL_TV, MARVEL_SUM_TO, MARVEL_SUM_V };
})();
