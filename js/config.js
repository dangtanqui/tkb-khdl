/* Cấu hình Firebase. apiKey của web không phải mật khẩu: trình duyệt nào cũng phải tải nó về nên không giấu được.
   Dữ liệu được bảo vệ bằng firestore.rules và bằng giới hạn tên miền của key (README mục 6). Để null thì trang chạy ở chế độ thử (dữ liệu chỉ lưu trên máy). */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDKU2uoHD4BVohOpYlmUXRP39IQ0EnhwhY",
  authDomain: "tkb-khdl.firebaseapp.com",
  projectId: "tkb-khdl",
  storageBucket: "tkb-khdl.firebasestorage.app",
  messagingSenderId: "692679464754",
  appId: "1:692679464754:web:35059dd960738e7226a92b"
};
