(function () {
"use strict";
const { SLOTS, C, ELECTIVES, PRESETS, SEM, ROSTER, ADMIN_HASH, MARVEL, MARVEL_TV, MARVEL_SUM_TO, MARVEL_SUM_V } = window.KHDL;

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const p2 = n => String(n).padStart(2, "0");
const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const ymd = dt => dt.getFullYear() + "-" + p2(dt.getMonth() + 1) + "-" + p2(dt.getDate());
const fmt = dt => p2(dt.getDate()) + "/" + p2(dt.getMonth() + 1) + "/" + dt.getFullYear();
const fmtShort = dt => p2(dt.getDate()) + "/" + p2(dt.getMonth() + 1);
const hm = dt => p2(dt.getHours()) + ":" + p2(dt.getMinutes());
const fmtTime = ms => { const d = new Date(ms); return fmt(d) + " " + hm(d); };
const DOW = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const addD = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const dayStart = dt => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
/* "Hôm nay 11:30", "Ngày mai 07:00", "Thứ 7 09/01 18:00" */
function relTime(ms) {
  const d = new Date(ms), days = Math.round((dayStart(d) - dayStart(new Date())) / 864e5);
  const day = days === 0 ? "Hôm nay" : days === 1 ? "Ngày mai" : days === -1 ? "Hôm qua" : DOW[d.getDay()] + " " + fmtShort(d);
  return day + " " + hm(d);
}
const keyOf = (fri, i) => "d" + fri.replace(/-/g, "") + "s" + i;
const STARS = n => "★".repeat(n) + "☆".repeat(5 - n);
const safeUrl = u => /^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const TC = k => ({ thuctap: 6, dean: 9 })[k] || 3;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, "0")).join("");
}
let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), 3500);
}
function toLocalInput(ms) { const d = new Date(ms); return ymd(d) + "T" + hm(d); }
function fromLocalInput(v) {
  if (!v) return 0;
  const [dp, tp] = v.split("T"), [hh, mm] = (tp || "00:00").split(":").map(Number);
  return new Date(pd(dp).setHours(hh, mm, 0, 0)).getTime();
}
/* Chữ có link: tự biến https://... thành link bấm được (sau khi đã escape) */
function linkify(s) {
  return esc(s).replace(/https?:\/\/[^\s<]+/g, u => {
    const clean = u.replace(/[).,!?;:]+$/, "");
    return '<a href="' + clean + '" target="_blank" rel="noopener">' + clean + "</a>" + u.slice(clean.length);
  });
}
const dayLabel = d => { const n = Math.round((dayStart(d) - dayStart(new Date())) / 864e5); return n === 0 ? "Hôm nay" : n === -1 ? "Hôm qua" : DOW[d.getDay()] + " " + fmt(d); };
/* Số Zalo: bỏ ký tự thừa, đổi +84 thành 0 */
function normZalo(v) {
  let z = String(v || "").replace(/[^0-9]/g, "");
  if (z.startsWith("84") && z.length >= 11) z = "0" + z.slice(2);
  return z;
}
const DEF_UPLOAD = "https://drive.google.com/drive/folders/1HciLvO-E84HkgV18veUVq0ZRsNv4tyr4";
const ICON = {
  search: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  pen: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
};

/* ================= giao diện sáng / tối ================= */
/* Chưa bấm nút thì theo cài đặt của máy; bấm rồi thì nhớ lựa chọn trên máy này. index.html đặt sẵn data-theme để lúc tải không bị nháy. */
const darkMq = window.matchMedia && matchMedia("(prefers-color-scheme: dark)");
const themeNow = () => { const t = store.get("khdl-theme", ""); return t === "dark" || t === "light" ? t : darkMq && darkMq.matches ? "dark" : "light"; };
const themeBtn = () => { const d = themeNow() === "dark", n = d ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"; return '<button type="button" class="bell" data-theme-btn aria-label="' + n + '" title="' + n + '">' + (d ? ICON.sun : ICON.moon) + "</button>"; };
function applyTheme() {
  const t = themeNow(), m = $('meta[name="theme-color"]');
  document.documentElement.dataset.theme = t;
  if (m) m.content = t === "dark" ? "#171e29" : "#1f5fa8";
  $$("[data-theme-btn]").forEach(b => { const f = document.activeElement === b; b.outerHTML = themeBtn(); if (f) $("[data-theme-btn]").focus(); });
}
document.addEventListener("click", e => { if (e.target.closest("[data-theme-btn]")) { store.set("khdl-theme", themeNow() === "dark" ? "light" : "dark"); applyTheme(); } });
if (darkMq && darkMq.addEventListener) darkMq.addEventListener("change", applyTheme);
applyTheme();

/* ================= data layer ================= */
/* Dữ liệu chung có 2 loại:
   1. khdl/state — chỉ admin ghi: overrides (đổi lịch từng buổi), materials, clinks (link Drive + link online của môn),
      notices, members (thêm/xóa thành viên), groups (nhóm Zalo), events (lịch thi, hạn nộp), att (điểm danh),
      polls (bình chọn, đăng ký đề tài, chia nhóm), features (bật/tắt tính năng).
   2. profiles/{mã băm email} — mỗi thành viên tự ghi vào hồ sơ của mình, không cần mật khẩu:
      n, img, zalo, bd (sinh nhật "MM-DD"), tc (môn tự chọn), abs (báo vắng), votes (bình chọn), polls (bình chọn do thành viên tạo),
      posts (rủ nhau), joins (tham gia lời rủ), notes (ảnh slide, ghi chép), snap (nhận chụp slide), tips (đề cũ, kinh nghiệm, code),
      rd (thông báo đã đọc), pop (lần cuối đóng hộp tin mới), cr (đã đọc chat đến lúc nào), evd (bài đã nộp).
      Gom phần của thành viên vào một tài liệu mỗi người để mỗi lần mở trang chỉ đọc khoảng 15 tài liệu (gói miễn phí đủ dùng).
   3. news/{id} (bảng tin, có ảnh) và chat/{id} (tin nhắn): mỗi bài, mỗi tin một tài liệu, chỉ tải 40 bài và 80 tin gần nhất.
   4. fund/{id} (sổ quỹ: ai cũng thêm được, chỉ admin sửa, xóa) và movies/{id} (phim: chỉ admin ghi, tắt tính năng thì chỉ admin đọc).
      receipts/{id} (ảnh hóa đơn của sổ quỹ) và album/{id} (ảnh kỷ niệm): chỉ tải khi cần xem. */
const DEL = { __del: 1 };
let STATE = normState({});
let PROF = {}, AVL = {}; /* hồ sơ, ảnh kiểu cũ */
let NEWS = [], CHAT = [], FUND = [], MOVIES = [], ALBUM = [];
const DB = { mode: "demo", fs: null, ref: null, auth: null, error: "", loaded: false, profLoaded: false, newsLoaded: false, denied: new Set() };
const rulesOld = () => DB.denied.size > 0;

function normState(s) {
  return {
    overrides: s.overrides || {},
    materials: s.materials || {},
    clinks: s.clinks || {},
    notices: Array.isArray(s.notices) ? s.notices : [],
    members: s.members || {},
    groups: Array.isArray(s.groups) ? s.groups : [],
    events: Array.isArray(s.events) ? s.events : [],
    att: s.att || {},
    polls: Array.isArray(s.polls) ? s.polls : [],
    features: s.features || {},
    duty: s.duty || {},
    pins: s.pins || {}, /* tin được admin ghim trên Bảng tin: { "n_<id>" | "b_<id>": thời điểm ghim } */
    /* Thư mục Drive chung để cả lớp tải ảnh slide, file lên. Admin sửa ở tab Quản lý. */
    upload: typeof s.upload === "string" ? s.upload : DEF_UPLOAD
  };
}
/* Bỏ đoạn /u/1/ (số thứ tự tài khoản Google trên máy admin), để link mở được trên máy người khác */
const cleanDrive = u => String(u || "").trim().replace(/(drive\.google\.com\/drive)\/u\/\d+\//, "$1/");
const uploadUrl = () => safeUrl(cleanDrive(STATE.upload));
function deepMerge(t, p) {
  for (const k in p) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    const v = p[k];
    if (v === undefined) continue;
    if (v && v.__del) delete t[k];
    else if (v && typeof v === "object" && !Array.isArray(v)) {
      if (!t[k] || typeof t[k] !== "object" || Array.isArray(t[k])) t[k] = {};
      deepMerge(t[k], v);
    } else t[k] = v;
  }
  return t;
}
function toFs(p) {
  const o = {};
  for (const k in p) {
    const v = p[k];
    if (v === undefined) continue;
    o[k] = v && v.__del ? firebase.firestore.FieldValue.delete()
      : v && typeof v === "object" && !Array.isArray(v) ? toFs(v) : v;
  }
  return o;
}
const saveErr = e => {
  console.error(e);
  toast(e && e.code === "permission-denied" ? "Không lưu được: Firestore Rules chưa cho phép. Nhắn admin dán lại file firestore.rules." : "Không lưu được. Kiểm tra mạng rồi thử lại.");
};
/* Ghi phần admin */
async function patch(p, okMsg) {
  const lg = logOf(logState, p);
  try {
    if (DB.mode === "firebase") await DB.ref.set(toFs(p), { merge: true });
    else { deepMerge(STATE, p); store.set("khdl-demo-state", STATE); render(); }
    writeLog(lg);
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) { saveErr(e); return false; }
}
/* Ghi vào hồ sơ của một thành viên */
async function pwrite(h, data, okMsg) {
  const lg = logOf(logProfile, h, data);
  try {
    if (DB.mode === "firebase") {
      /* Cập nhật ngay trên máy để giao diện đổi liền, không chờ máy chủ (mạng yếu vẫn mượt) */
      PROF[h] = deepMerge(JSON.parse(JSON.stringify(PROF[h] || {})), data);
      await DB.fs.collection("profiles").doc(h).set(toFs(data), { merge: true });
    } else {
      const all = store.get("khdl-demo-profiles", {});
      all[h] = deepMerge(all[h] || {}, data);
      store.set("khdl-demo-profiles", all); PROF = all; renderSoon();
    }
    writeLog(lg);
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) { saveErr(e); return false; }
}
const pmine = data => pwrite(me(), data);
/* Ghi một bài bảng tin hoặc một tin nhắn (data = null là xóa) */
async function colWrite(col, id, data, okMsg) {
  const lg = logOf(logCol, col, id, data);
  try {
    if (DB.mode === "firebase") {
      const ref = DB.fs.collection(col).doc(id);
      if (data === null) await ref.delete(); else await ref.set(data, { merge: true });
    } else {
      const key = "khdl-demo-" + col, all = store.get(key, {});
      if (data === null) delete all[id]; else all[id] = Object.assign(all[id] || {}, data);
      if (!store.set(key, all)) throw new Error("Bộ nhớ máy đầy");
      setCol(col, docsToList(all));
    }
    writeLog(lg);
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) { saveErr(e); return false; }
}
const docsToList = m => Object.keys(m).map(id => Object.assign({}, m[id], { id }));
function setCol(col, list) {
  if (XC[col]) { XC[col] = list.filter(x => x && x.at && typeof x.t === "string").sort((a, b) => b.at - a.at); renderSoon(); return; }
  list = list.filter(x => x && typeof x.h === "string" && typeof x.t === "string" && x.at);
  if (col === "news") { NEWS = list.sort((a, b) => b.at - a.at); DB.newsLoaded = true; renderSoon(); }
  else if (col === "fund") { FUND = list; renderSoon(); }
  else if (col === "movies") { MOVIES = list; DB.moviesLoaded = true; renderSoon(); }
  else if (col === "album") { ALBUM = list.sort((a, b) => b.at - a.at); renderSoon(); }
  else { CHAT = list.sort((a, b) => a.at - b.at); chatChanged(); }
}

/* ================= lịch sử thao tác (chỉ admin xem) ================= */
/* Mọi hàm ghi dữ liệu (patch, pwrite, colWrite, fundWrite) đều gọi writeLog sau khi ghi xong, nên tính năng mới tự có lịch sử.
   logs/{id}: chỉ thêm, không ai sửa hay xóa được, chỉ admin đọc (firestore.rules). Hòm thư ẩn danh không bao giờ được ghi vào đây.
   Thành viên không có mật khẩu nên tên trong lịch sử là email họ đã nhập; adm = đã đăng nhập admin bằng mật khẩu thật. */
const LOG_A = { in: ["Vào trang", "offl"], out: ["Đăng xuất", "self"], add: ["Thêm", "on"], edit: ["Sửa", "chg"], del: ["Xóa", "cancel"], bad: ["Cảnh báo", "cancel"] };
const LOG_P = { bills: "khoản thu", polls: "bình chọn", posts: "lời rủ", notes: "link slide, ghi chép", tips: "đề cũ, kinh nghiệm, code", mats: "tài liệu", evs: "lịch thi, hạn nộp", ntc: "thông báo", qs: "câu hỏi", ans: "câu trả lời",
  sums: "tóm tắt buổi", grp: "tin ghép nhóm", lend: "món đồ", ovr: "buổi học", abs: "báo vắng", snap: "nhận chụp slide", paid: "báo đã chuyển tiền", votes: "phiếu bình chọn", joins: "tham gia", dty: "đánh dấu đã trực", dua: "người trực nhật" };
const LOG_ME = { n: "tên gọi", img: "ảnh đại diện", zalo: "số Zalo", bd: "sinh nhật", tc: "môn tự chọn", acct: "số tài khoản", qr: "mã QR" };
const LOG_S = { overrides: "buổi học", notices: "thông báo", members: "thành viên", groups: "nhóm Zalo", events: "lịch thi, hạn nộp", polls: "bình chọn", att: "điểm danh", clinks: "link Drive, link online của môn", materials: "tài liệu", pins: "tin ghim" };
const LOG_C = { news: "bài bảng tin", chat: "tin nhắn", fund: "dòng sổ quỹ", album: "mục album", movies: "phim", blog: "bài blog", feedback: "góp ý trang web" };
const LOG_F = { t: "nội dung", q: "câu hỏi", text: "nội dung", a: "trả lời", amt: "số tiền", per: "mỗi người", total: "tổng", d: "ngày", due: "hạn", when: "giờ", close: "hạn chót", mode: "hình thức", gio: "giờ bắt đầu", room: "phòng", c: "môn", note: "ghi chú", who: "người nhận", u: "link", closed: "khóa", st: "trạng thái", rep: "trả lời", to: "người mượn", md: "bài viết" };
const shortT = (s, n) => { s = String(s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
const slotName = key => { const s = sessionByKey(key); return s ? s.slot.day + " " + fmtShort(s.at) + " " + s.slot.part.toLowerCase() + (s.c ? " · " + C[s.c].n : "") : ""; };
function logVal(k, v) {
  if (v == null || v === "" || v === 0 || v === false || v.__del) return "(trống)";
  if (k === "amt" || k === "per" || k === "total") return money(v);
  if (k === "due" || k === "when" || k === "close") return typeof v === "number" ? fmtTime(v) : v;
  if (k === "mode") return MODE_LABEL[v] || v;
  if (k === "c") return C[v] ? C[v].n : v;
  if (k === "to") return dispName(v);
  if (k === "st") return FBS[v] ? FBS[v][0] : shortT(v, 40);
  return v === true ? "có" : shortT(v, 40);
}
const logTitle = v => v && typeof v === "object" ? v.t || v.q || v.text || v.n || v.r || "" : "";
/* Một mục thay đổi: old = trước đó, v = phần ghi mới. Trả về { a, t }, có ghi "trước → sau" cho các trường quan trọng */
function logItem(name, old, v, title) {
  const gone = v == null || v.__del || v.del, a = gone ? "del" : old ? "edit" : "add", diff = [];
  if (a === "edit" && typeof v === "object" && typeof old === "object") for (const k in LOG_F) {
    if (!(k in v) || (v[k] && typeof v[k] === "object" && !v[k].__del)) continue;
    const x = logVal(k, old[k]), y = logVal(k, v[k]);
    if (x !== y) diff.push(LOG_F[k] + ": " + x + " → " + y); else if (String(old[k] || "") !== String(v[k] || "") && !(v[k] && v[k].__del)) diff.push(LOG_F[k]);
  }
  const t = title || logTitle(v) || logTitle(old);
  return { a, t: name + (t ? ' "' + shortT(t, 80) + '"' : "") + (diff.length ? " (" + diff.slice(0, 3).join("; ") + ")" : "") };
}
function logProfile(h, data) {
  const out = [], old = P(h), mine = [];
  for (const k in data) {
    if (k in LOG_ME) { const a = old[k], b = data[k] && data[k].__del ? undefined : data[k]; if (JSON.stringify(a || "") !== JSON.stringify(b || "")) mine.push(LOG_ME[k]); continue; }
    if (!LOG_P[k]) continue; /* đã đọc, đã xem chat… thì không ghi */
    for (const id in data[k]) {
      const v = data[k][id], o = (old[k] || {})[id];
      let title = ["ovr", "abs", "snap", "sums"].includes(k) ? slotName(id) : k === "dty" ? dayName(id) : k === "dua" ? dayName(id) + (Array.isArray(v) ? ": " + v.map(dispName).join(", ") : "") : "";
      if (k === "votes") title = (allPolls().find(p => p.id === id) || {}).q;
      if (k === "paid") title = (allBills().find(b => b.id === id) || {}).t;
      if (k === "joins") activeProfiles().forEach(([, p]) => ["posts", "grp", "lend"].forEach(f => { if ((p[f] || {})[id]) title = p[f][id].t; }));
      const it = logItem(LOG_P[k], o, v, title);
      if (k === "bills" && v.ok) it.t += " (" + Object.keys(v.ok).map(x => (v.ok[x].__del ? "bỏ xác nhận " : "xác nhận đã nhận tiền của ") + dispName(x)).join(", ") + ")";
      out.push(it);
    }
  }
  if (mine.length) out.push({ a: "edit", t: "hồ sơ: " + mine.join(", ") });
  if (h !== me()) out.forEach(x => (x.t += " [của " + (dispName(h) || "thành viên cũ") + "]"));
  return out;
}
function logState(p) {
  const out = [];
  for (const k in p) {
    const old = STATE[k], v = p[k];
    if (k === "features") { for (const f in v) out.push({ a: "edit", t: (v[f] ? "bật" : "tắt") + " tính năng " + (FEAT_N[f] || f) }); continue; }
    if (k === "duty") { out.push({ a: "edit", t: "phân công trực nhật" }); continue; }
    if (!LOG_S[k]) { out.push({ a: "edit", t: k === "upload" ? "thư mục Drive chung" : k }); continue; }
    if (Array.isArray(v)) {
      const o = Array.isArray(old) ? old : [], ids = new Set(v.map(x => x.id));
      v.forEach(x => { const b = o.find(y => y.id === x.id); if (JSON.stringify(b) !== JSON.stringify(x)) out.push(logItem(LOG_S[k], b, x)); });
      o.forEach(x => { if (!ids.has(x.id)) out.push(logItem(LOG_S[k], x, null)); });
    } else for (const id in v) out.push(logItem(LOG_S[k], (old || {})[id], k === "members" && v[id].off === 1 ? null : v[id], k === "overrides" || k === "att" ? slotName(id) : k === "clinks" ? (C[id] || {}).n : k === "members" ? memberName(id) || v[id].n : ""));
  }
  return out;
}
const colList = col => XC[col] || { news: NEWS, chat: CHAT, fund: FUND, movies: MOVIES, album: ALBUM }[col] || [];
function logCol(col, id, data) {
  if (!LOG_C[col]) return [];
  const old = colList(col).find(x => x.id === id);
  if (col === "chat" && data && !old) return []; /* tin nhắn mới đã nằm trong chat */
  const it = logItem(LOG_C[col], old, data);
  if (old && old.h !== me()) it.t += " [của " + (dispName(old.h) || "thành viên cũ") + "]";
  return [it];
}
/* Tính nội dung trước khi ghi (cần dữ liệu cũ). Lỗi ở đây không được làm hỏng việc ghi chính */
const logOf = (fn, ...a) => { try { return fn(...a); } catch (e) { console.error(e); return []; } };
function writeLog(list, h) {
  h = h || me(); if (!h || !list.length) return;
  const a = list[0].a, more = list.length > 6 ? " … và " + (list.length - 6) + " mục nữa" : "";
  const t = (list.slice(0, 6).map(x => (x.a !== a ? LOG_A[x.a][0].toLowerCase() + " " : "") + x.t).join(" · ") + more).slice(0, 600);
  const d = { h, a, t, at: Date.now() }; if (session.realAdmin) d.adm = true;
  if (DB.mode === "firebase") { DB.fs.collection("logs").doc(uid()).set(d).catch(() => {}); return; }
  const all = store.get("khdl-demo-logs", {}); all[uid()] = d; store.set("khdl-demo-logs", all); setCol("logs", docsToList(all));
}
const deviceName = () => (isIOS() ? "iPhone, iPad" : /android/i.test(navigator.userAgent) ? "Android" : "máy tính") + (isStandalone() ? ", ứng dụng đã cài" : "");
/* Đăng nhập được nhớ lại nên ít khi phải nhập lại: ghi thêm "mở trang", mỗi máy một lần mỗi ngày */
function logVisit(how) {
  const k = me() + ymd(new Date()); if (!how && store.get("khdl-log-day", "") === k) return;
  store.set("khdl-log-day", k); writeLog([{ a: "in", t: (how || "mở trang") + " (" + deviceName() + ")" }]);
}

/* Các bộ dữ liệu chỉ nghe khi cần: may = được phép đọc, want = đang cần, n = số mục tải mỗi lần */
const XC = { blog: [], feedback: [], anon: [], logs: [] };
const SUB = {
  blog: { n: 30, may: () => canBlog(true), want: () => true },
  feedback: { n: 50, may: () => true, want: () => session.realAdmin || currentTab() === "gop-y" },
  anon: { n: 100, may: () => session.realAdmin, want: () => true },
  logs: { n: 150, may: () => session.realAdmin, want: () => currentTab() === "lich-su" }
};
function syncSubs(more) {
  if (DB.mode !== "firebase" || !DB.loaded) return;
  for (const c in SUB) {
    const s = SUB[c], ok = s.may();
    if (s.un && (!ok || more === c)) { s.un(); s.un = null; if (!ok) XC[c] = []; }
    if (ok && s.want() && !s.un && !DB.denied.has(c)) s.un = DB.fs.collection(c).orderBy("at", "desc").limit(s.n).onSnapshot(qs => {
      const l = []; qs.forEach(d => l.push(Object.assign({}, d.data(), { id: d.id }))); setCol(c, l);
    }, err => { console.error(err); s.un = null; XC[c] = []; if (err.code === "permission-denied") DB.denied.add(c); renderSoon(); });
  }
}
const moreBtn = c => DB.mode === "firebase" && XC[c].length >= SUB[c].n ? '<div><button type="button" data-more="' + c + '">Xem cũ hơn</button></div>' : "";
const deniedHTML = "<p class=\"muted\">Phần này chưa dùng được. Admin cần dán lại file firestore.rules mới trên Firebase.</p>";
let lgA = "", lgH = "";
function logsHTML() {
  const list = XC.logs.filter(x => LOG_A[x.a] && (!lgA || x.a === lgA) && (!lgH || x.h === lgH));
  const chip = (v, n) => '<button type="button" class="preset" data-lg-a="' + v + '" aria-pressed="' + (v === lgA) + '">' + n + "</button>";
  let day = "", out = "";
  list.forEach(x => {
    const d = new Date(x.at), dl = dayLabel(d); if (dl !== day) { out += (day ? "</ul>" : "") + "<h3>" + dl + '</h3><ul class="logs card">'; day = dl; }
    out += "<li>" + avatarHTML(x.h, dispName(x.h), 24) + '<div><b>' + esc(dispName(x.h) || "Thành viên cũ") + "</b>" + (x.adm ? ' <span class="tag admin">Admin</span>' : "") + ' <span class="tag ' + LOG_A[x.a][1] + '">' + LOG_A[x.a][0] + "</span> " + esc(x.t) + '</div><time class="small muted">' + hm(d) + "</time></li>";
  });
  return "<h2>Lịch sử</h2>" + (DB.denied.has("logs") ? deniedHTML : '<p class="sub">Chỉ bạn xem được. Không ai sửa hay xóa được lịch sử, kể cả bạn. Thành viên không có mật khẩu, nên tên ở đây là email họ đã nhập; chỉ dòng có nhãn Admin là chắc chắn.</p>'
    + '<div class="presets">' + chip("", "Tất cả") + chip("in", "Vào trang") + chip("add", "Thêm") + chip("edit", "Sửa") + chip("del", "Xóa") + chip("bad", "Cảnh báo") + "</div>"
    + '<label class="f" for="lg-h" style="max-width:260px">Người<select id="lg-h"><option value="">Mọi người</option>' + allMembers().map(m => '<option value="' + m.h + '"' + (m.h === lgH ? " selected" : "") + ">" + esc(m.n) + "</option>").join("") + "</select></label>"
    + (out ? out + "</ul>" : '<p class="muted">Chưa có gì.</p>') + moreBtn("logs"));
}

/* ================= members & profiles ================= */
/* Danh sách lớp = danh sách gốc trong data.js, cộng người admin thêm, trừ người admin xóa */
function memberName(h) {
  const m = STATE.members[h];
  if (m && m.off) return "";
  return (m && m.n) || ROSTER[h] || "";
}
const P = h => PROF[h] || {};
/* Tên hiển thị: tên tự đặt trong hồ sơ, nếu chưa có thì tên trong danh sách lớp */
const dispName = h => P(h).n || memberName(h);
function allMembers() {
  const hs = new Set(Object.keys(ROSTER).concat(Object.keys(STATE.members)));
  return Array.from(hs).filter(h => memberName(h))
    .map(h => ({ h, n: dispName(h) }))
    .sort((a, b) => a.n.localeCompare(b.n, "vi"));
}
/* Duyệt hồ sơ của các thành viên còn trong lớp */
const activeProfiles = () => Object.keys(PROF).filter(h => memberName(h)).map(h => [h, PROF[h]]);
const AV_OK = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const avatarImg = h => { const v = P(h).img || AVL[h] || ""; return AV_OK.test(v) ? v : ""; };
const initials = n => Array.from(String(n || "?").replace(/\s+/g, "")).slice(0, 2).join("").toLocaleUpperCase("vi");
function avatarHTML(h, n, size) {
  const img = avatarImg(h);
  const hue = parseInt(String(h).slice(0, 4), 16) % 360 || 210;
  return '<span class="av" style="--s:' + (size || 32) + "px;--h:" + hue + '" title="' + esc(n || dispName(h)) + '">'
    + (img ? '<img src="' + esc(img) + '" alt="">' : esc(initials(n || dispName(h)))) + "</span>";
}
/* Dãy ảnh nhỏ kèm tên */
function peopleHTML(hs, max) {
  if (!hs.length) return "";
  const shown = hs.slice(0, max || 99);
  return '<span class="ppl">' + shown.map(h => '<span class="pp">' + avatarHTML(h, dispName(h), 20) + "<span>" + esc(dispName(h)) + "</span></span>").join("")
    + (hs.length > shown.length ? '<span class="muted">+' + (hs.length - shown.length) + "</span>" : "") + "</span>";
}
const zaloOf = h => { const z = P(h).zalo; return /^[0-9]{9,11}$/.test(z || "") ? z : ""; };
const bdayOn = () => !!STATE.features.bday;

/* ================= session ================= */
/* realAdmin: đã đăng nhập admin thật · preview: admin đang bấm "xem như thành viên" */
const session = { user: store.get("khdl-user", null), realAdmin: false, preview: false };
const isAdmin = () => session.realAdmin && !session.preview;
const me = () => session.user && session.user.h;
let markReady;
const ready = new Promise(r => (markReady = r));

function initData() {
  const cfg = window.FIREBASE_CONFIG;
  if (cfg && cfg.apiKey) {
    if (!window.firebase) { DB.error = "Không tải được thư viện Firebase. Kiểm tra kết nối mạng rồi tải lại trang."; }
    else {
      try {
        firebase.initializeApp(cfg);
        DB.mode = "firebase";
        DB.auth = firebase.auth();
        const fs = DB.fs = firebase.firestore();
        /* Lưu dữ liệu trên máy để mở lại khi mạng yếu vẫn xem được lịch */
        fs.enablePersistence({ synchronizeTabs: true }).catch(() => {});
        DB.ref = fs.collection("khdl").doc("state");
        DB.ref.onSnapshot(snap => {
          STATE = normState(snap.exists ? snap.data() : {}); DB.error = ""; DB.loaded = true; markReady(); syncMovies(); syncSubs(); renderSoon();
        }, err => {
          console.error(err); markReady();
          DB.error = err.code === "permission-denied"
            ? "Không đọc được dữ liệu chung: Firestore chưa cấu hình quyền (Rules). Admin xem mục 2 trong README."
            : "Không tải được dữ liệu chung (" + err.code + ").";
          renderSoon();
        });
        const denied = name => err => { console.error(err); if (name === "news") DB.newsLoaded = true; if (name === "profiles") DB.profLoaded = true; if (err.code === "permission-denied") DB.denied.add(name); renderSoon(); };
        fs.collection("profiles").onSnapshot(qs => {
          const m = {}; qs.forEach(d => { m[d.id] = d.data(); }); PROF = m; DB.profLoaded = true; DB.denied.delete("profiles"); renderSoon();
        }, denied("profiles"));
        fs.collection("news").orderBy("at", "desc").limit(40).onSnapshot(qs => {
          const l = []; qs.forEach(d => l.push(Object.assign({}, d.data(), { id: d.id }))); DB.denied.delete("news"); setCol("news", l);
        }, denied("news"));
        fs.collection("chat").orderBy("at", "desc").limit(80).onSnapshot(qs => {
          const l = []; qs.forEach(d => l.push(Object.assign({}, d.data(), { id: d.id }))); DB.denied.delete("chat"); setCol("chat", l);
        }, denied("chat"));
        fs.collection("fund").onSnapshot(qs => {
          const l = []; qs.forEach(d => l.push(Object.assign({}, d.data(), { id: d.id }))); DB.denied.delete("fund"); setCol("fund", l);
        }, denied("fund"));
        fs.collection("avatars").onSnapshot(qs => {
          const o = {}; qs.forEach(d => { const v = d.data(); if (v && typeof v.img === "string") o[d.id] = v.img; }); AVL = o; renderSoon();
        }, () => {});
        DB.auth.onAuthStateChanged(async u => {
          session.realAdmin = !!(u && u.email && (await sha256(u.email.toLowerCase())) === ADMIN_HASH);
          syncMovies(); syncSubs();
          renderSoon();
        });
        return;
      } catch (e) { console.error(e); DB.error = "Cấu hình Firebase không hợp lệ."; DB.mode = "demo"; }
    }
  }
  STATE = normState(store.get("khdl-demo-state", {}));
  PROF = store.get("khdl-demo-profiles", {}); AVL = store.get("khdl-demo-avatars", {});
  NEWS = docsToList(store.get("khdl-demo-news", {})).sort((a, b) => b.at - a.at);
  CHAT = docsToList(store.get("khdl-demo-chat", {})).sort((a, b) => a.at - b.at);
  FUND = docsToList(store.get("khdl-demo-fund", {}));
  MOVIES = docsToList(store.get("khdl-demo-movies", {}));
  for (const c in XC) XC[c] = docsToList(store.get("khdl-demo-" + c, {})).sort((a, b) => b.at - a.at);
  ALBUM = docsToList(store.get("khdl-demo-album", {})).sort((a, b) => b.at - a.at);
  DB.loaded = DB.profLoaded = DB.newsLoaded = true; markReady();
  session.realAdmin = !!store.get("khdl-demo-admin", false) && !!session.user && session.user.h === ADMIN_HASH;
}

/* ================= electives ================= */
/* Lựa chọn của từng người lưu trong hồ sơ (tc), nên mở trên máy khác vẫn còn, và cả lớp thấy ai chọn môn nào.
   Mặc định chưa chọn môn nào; bộ gợi ý chỉ là nút bấm để chọn nhanh. */
let picks = store.get("khdl-electives-v3", []).filter(k => C[k] && C[k].grp).slice(0, 5);
function loadPicks() { const tc = P(me()).tc; if (Array.isArray(tc)) picks = tc.filter(k => C[k] && C[k].grp).slice(0, 5); }
const ordered = () => picks.slice().sort((a, b) => C[a].rank - C[b].rank);
const resolveC = key => /^TC\d$/.test(key) ? (ordered()[+key[2] - 1] || null) : key;
const norm = cell => cell == null ? null : typeof cell === "string" ? { c: cell } : cell;
const semCourses = sem => sem.elective ? ordered() : sem.id === "hk4" ? ["thuctap", "dean"] : sem.courses;
const semOfCourse = k => SEM.find(s => s.elective ? !!(C[k] && C[k].grp) : semCourses(s).includes(k)) || SEM[0];
const courseLink = k => (k && STATE.clinks[k]) || {};
function syncPicks() { store.set("khdl-electives-v3", picks); store.set("khdl-tc-shared", 1); pmine({ tc: picks.slice(0, 5) }); }
/* Ai đã chọn môn tự chọn nào */
function electiveVotes() {
  const m = {};
  activeProfiles().forEach(([h, p]) => { (Array.isArray(p.tc) ? p.tc : []).slice(0, 5).forEach(k => { if (C[k] && C[k].grp) (m[k] = m[k] || []).push(h); }); });
  return m;
}

/* ================= schedule model ================= */
function semOf(dateStr) {
  for (const s of SEM) if (dateStr >= s.start && dateStr <= s.end) return s;
  return dateStr < SEM[0].start ? SEM[0] : SEM[SEM.length - 1];
}
function semRows(sem) {
  const rows = (sem.rows || []).slice();
  const have = new Set(rows.filter(r => r.type === "week").map(r => r.fri));
  for (const k in MOV) {
    if (!MOV[k].c) continue; /* không có môn thì không phải buổi học bù */
    const m = k.match(/^d(\d{4})(\d{2})(\d{2})s(\d{1,2})$/);
    if (!m) continue;
    const fri = m[1] + "-" + m[2] + "-" + m[3];
    if (have.has(fri) || semOf(fri).id !== sem.id) continue;
    have.add(fri);
    rows.push({ type: "week", fri, cells: [null, null, null, null, null, null], extra: true });
  }
  rows.sort((a, b) => (a.fri || a.from).localeCompare(b.fri || b.from));
  return rows;
}
/* Đổi lịch từng buổi: admin ghi ở khdl/state (overrides), thành viên ghi trong hồ sơ của mình (ovr).
   Thay đổi mới nhất thắng, để hôm admin vắng thì bạn khác cập nhật được lời cô dặn.
   Môn của buổi học bù (c): lấy của admin nếu có, không thì của bạn đã thêm buổi đó, để người sau sửa phòng, giờ không làm mất môn. */
let MOV = {};
function buildMov() {
  const all = {}, add = (k, o, by) => { if (o && /^d\d{8}s\d{1,2}$/.test(k)) (all[k] = all[k] || []).push(Object.assign({}, o, { by, at: o.at || 0 })); };
  for (const k in STATE.overrides) add(k, STATE.overrides[k], "");
  activeProfiles().forEach(([h, p]) => { for (const k in (p.ovr || {})) add(k, p.ovr[k], h); });
  MOV = {};
  for (const k in all) {
    const l = all[k].sort((a, b) => b.at - a.at || !!a.by - !!b.by); /* mới nhất trước; cùng lúc thì admin trước */
    const src = l.find(o => !o.by && C[o.c]) || l.find(o => C[o.c]);
    MOV[k] = Object.assign({}, l[0], { c: src ? src.c : undefined });
  }
}
/* Mục cũ admin tạo trong khdl/state (bình chọn, tài liệu, lịch thi) chỉ ghi được khi đăng nhập admin bằng mật khẩu.
   Để Quí vào dạng thành viên vẫn sửa, xóa được: bản sửa lưu trong hồ sơ của admin, cùng mã, đè lên bản cũ; { del: true } nghĩa là đã xóa. */
function withAdminEdits(list, field) {
  const ed = P(ADMIN_HASH)[field] || {}, out = [];
  list.forEach(x => { const e = ed[x.id]; if (e && e.del) return; out.push(e ? Object.assign({}, x, e, { id: x.id, own: ADMIN_HASH }) : x); });
  return out;
}
const oldMatIds = () => { const s = new Set(); for (const c in STATE.materials) (STATE.materials[c] || []).forEach(it => it && it.id && s.add(it.id)); return s; };
/* Ghi một mục: mục cũ của admin thì ghi bản sửa vào hồ sơ admin, mục khác thì ghi vào hồ sơ người tạo */
function saveItem(field, oldIds, own, id, item, msg) {
  if (!own || (own === ADMIN_HASH && oldIds.has(id))) return pwrite(ADMIN_HASH, { [field]: { [id]: item === DEL ? { del: true } : item } }, msg);
  return pwrite(own, { [field]: { [id]: item } }, msg);
}
/* Tài liệu: của admin (khdl/state) và do thành viên thêm (hồ sơ, mats) */
function allMats(k) {
  const old = [];
  for (const c in STATE.materials) if (C[c]) (STATE.materials[c] || []).forEach(it => { if (it && it.u && it.id) old.push(Object.assign({}, it, { c, own: "" })); });
  const ids = new Set(old.map(x => x.id));
  const out = withAdminEdits(old, "mats");
  activeProfiles().forEach(([h, p]) => {
    for (const id in (p.mats || {})) {
      const it = p.mats[id];
      if (h === ADMIN_HASH && ids.has(id)) continue; /* bản sửa của mục cũ, đã gộp ở trên */
      if (it && !it.del && it.u && C[it.c]) out.push(Object.assign({}, it, { id, own: h }));
    }
  });
  return out.filter(x => !k || x.c === k).sort((a, b) => (a.at || 0) - (b.at || 0));
}
/* Giờ vào học riêng của một buổi (gio, "HH:MM", chỉ cho trên lớp và online). Giờ kết thúc luôn theo lịch gốc.
   Trả về "" nếu trống hoặc trùng giờ gốc, null nếu không hợp lệ (phải trước giờ kết thúc và không sớm hơn giờ gốc quá 3 tiếng, để không nhầm 6 giờ sáng với 6 giờ tối). */
const slotStart = slot => p2(slot.sh) + ":" + p2(slot.sm);
function cleanGio(slot, v) {
  if (!v || v === slotStart(slot)) return "";
  const m = String(v).match(/^([01]\d|2[0-3]):([0-5]\d)$/); if (!m) return null;
  const t = +m[1] * 60 + +m[2];
  return t < slot.eh * 60 + slot.em && t >= slot.sh * 60 + slot.sm - 180 ? m[0] : null;
}
const gioErr = slot => toast("Giờ bắt đầu phải từ " + p2(slot.sh - 3) + ":" + p2(slot.sm) + " đến trước " + p2(slot.eh) + ":" + p2(slot.em) + ".");
function gioField(id, slot, v, hidden) {
  return '<label class="f" for="' + id + '" data-for-mode="off on"' + (hidden ? " hidden" : "") + '>Giờ bắt đầu<input type="time" id="' + id + '" value="' + esc(v || slotStart(slot)) + '"></label>';
}
function cellAt(row, i) {
  const base = norm(row.cells[i]);
  const key = keyOf(row.fri, i);
  const ov = MOV[key] || null;
  const sem = semOf(row.fri);
  const slot = SLOTS[i];
  const day = addD(pd(row.fri), slot.d);
  const s = { key, row, i, slot, time: slot.time, gio: "", sem, c: null, mode: null, hol: null, room: "", link: "", note: "", changed: !!ov, extra: !base && !!ov, tc: null,
    at: new Date(day.getFullYear(), day.getMonth(), day.getDate(), slot.sh, slot.sm),
    end: new Date(day.getFullYear(), day.getMonth(), day.getDate(), slot.eh, slot.em) };
  if (base) {
    if (base.hol) { s.hol = base.hol; s.mode = "cancel"; }
    else {
      s.c = resolveC(base.c);
      if (/^TC\d$/.test(base.c)) s.tc = base.c;
      s.mode = base.self ? "self" : base.on ? "on" : "off";
    }
  }
  if (ov) {
    if (ov.c && C[ov.c]) s.c = ov.c;
    if (ov.mode) s.mode = ov.mode;
    if (ov.room) s.room = ov.room;
    if (ov.note) s.note = ov.note;
    s.by = ov.by || "";
  }
  if (!s.c && !s.hol) return null;
  if (!s.mode) s.mode = "off";
  const gio = ov && isClass(s) ? cleanGio(slot, ov.gio) : "";
  if (gio) {
    const [h, m] = gio.split(":");
    s.gio = gio; s.time = +h + ":" + m + " – " + slot.time.split(" – ")[1];
    s.at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), +h, +m);
  }
  if (s.mode === "off" && !s.room && s.c) s.room = sem.status === "off" && C[s.c].room ? "Phòng " + C[s.c].room : "";
  /* Mỗi môn có một link học online dùng chung cho mọi buổi online của môn đó */
  if (s.mode === "on") s.link = safeUrl(ov && ov.link) || safeUrl(courseLink(s.c).meet);
  /* Buổi đã qua giờ kết thúc: tô xám. Buổi học thật (trên lớp hoặc online) thì gắn nhãn "Đã học" */
  s.past = s.end <= new Date();
  s.done = !!s.c && (s.mode === "off" || s.mode === "on") && s.past;
  return s;
}
function allSessions() {
  const out = [];
  SEM.forEach(sem => semRows(sem).forEach(r => {
    if (r.type !== "week") return;
    for (let i = 0; i < SLOTS.length; i++) { const s = cellAt(r, i); if (s) out.push(s); }
  }));
  return out.sort((a, b) => a.at - b.at);
}
function findRowByFri(fri) {
  const sem = semOf(fri);
  return semRows(sem).find(r => r.type === "week" && r.fri === fri) || { type: "week", fri, cells: [null, null, null, null, null, null], extra: true };
}
function sessionByKey(key) {
  const m = String(key).match(/^d(\d{4})(\d{2})(\d{2})s(\d{1,2})$/); if (!m) return null;
  return cellAt(findRowByFri(m[1] + "-" + m[2] + "-" + m[3]), +m[4]);
}
function allBands() {
  const out = [];
  SEM.forEach(sem => (sem.rows || []).forEach(r => { if (r.type === "band") out.push(r); }));
  return out;
}
const isClass = s => s.c && (s.mode === "off" || s.mode === "on");
function nextSession(list) {
  const now = new Date();
  return (list || allSessions()).find(s => isClass(s) && s.end > now) || null;
}
const MODE_LABEL = { off: "Trên lớp", on: "Online", cancel: "Nghỉ", self: "Tự nghiên cứu" };
const MODE_TAG = { off: "offl", on: "on", cancel: "cancel", self: "self" };
function whereText(s) {
  if (s.mode === "on") return "Online";
  if (s.mode === "off") return s.room || (s.sem.status === "off" ? "Trên lớp" : "Phòng: chờ thông báo");
  return MODE_LABEL[s.mode];
}
/* Phòng học kèm link tới sơ đồ trường */
function whereHTML(s) {
  const t = whereText(s);
  return s.mode === "off" && s.room ? '<a href="#so-do" title="Xem sơ đồ trường">' + esc(t) + "</a>" : esc(t);
}
const doneTag = '<span class="tag done">✓ Đã học</span>';
function onlineHTML(s, big) {
  if (s.mode !== "on" || s.done) return "";
  return s.link
    ? '<a class="btn' + (big ? " primary" : " sm on-btn") + '" href="' + esc(s.link) + '" target="_blank" rel="noopener">Vào lớp online</a>'
    : '<span class="muted nolink">Chưa có link online</span>';
}
/* Link học online của môn, hoặc dòng "chưa có" */
function courseOnlineHTML(k) {
  const u = safeUrl(courseLink(k).meet);
  return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">Link học online</a>' : '<span class="muted nolink">Chưa có link online</span>';
}

/* ================= attendance ================= */
/* Báo vắng: thành viên tự báo (kèm lý do, cả lớp thấy để nói lại với thầy cô). Điểm danh: admin ghi lại. */
function absList(key) {
  return activeProfiles().filter(([h, p]) => p.abs && p.abs[key]).map(([h, p]) => ({ h, r: p.abs[key].r || "", at: p.abs[key].at || 0 }))
    .sort((a, b) => a.at - b.at);
}
const rollOf = key => STATE.att[key] || null;
const wasAbsent = (key, h) => { const r = rollOf(key); return !!(r && r.abs && r.abs[h]); };
function attStats(h, course) {
  let n = 0, a = 0;
  for (const key in STATE.att) {
    const s = sessionByKey(key);
    if (!s || !s.c || (course && s.c !== course)) continue;
    n++; if (wasAbsent(key, h)) a++;
  }
  return { n, a };
}
function attHTML(s) {
  if (!isClass(s)) return "";
  const h = me(), out = [];
  const roll = rollOf(s.key), ab = absList(s.key), mine = ab.some(x => x.h === h);
  if (ab.length) out.push('<div class="abs-list"><b>Báo vắng (' + ab.length + "):</b> " + ab.map(x => esc(dispName(x.h)) + (x.r ? ' <span class="muted">(' + esc(x.r) + ")</span>" : "")).join(", ") + "</div>");
  const row = [];
  if (roll) {
    const total = allMembers().length, absN = Object.keys(roll.abs || {}).length;
    row.push(wasAbsent(s.key, h) ? '<span class="tag cancel">Bạn vắng</span>' : '<span class="tag offl">Bạn có mặt</span>');
    if (isAdmin()) row.push('<span class="muted">Điểm danh: ' + (total - absN) + "/" + total + " có mặt</span>");
  } else if (!s.past) {
    row.push(mine
      ? '<span class="tag cancel">Bạn đã báo vắng</span><button type="button" class="link-btn" data-unabs="' + s.key + '">Hủy báo vắng</button>'
      : '<button type="button" class="link-btn" data-abs="' + s.key + '">Báo vắng buổi này</button>');
  }
  /* Nút điểm danh hiện từ 3 giờ trước buổi học trở đi */
  if (isAdmin() && s.at.getTime() - Date.now() < 3 * 3600e3) row.push('<button type="button" class="link-btn" data-roll="' + s.key + '">' + (roll ? "Sửa điểm danh" : "Điểm danh") + "</button>");
  if (row.length) out.push('<div class="att">' + row.join("") + "</div>");
  return out.join("");
}

/* ================= notes (ảnh slide, ghi chép theo buổi) ================= */
function notesOf(key) {
  const out = [];
  activeProfiles().forEach(([h, p]) => { for (const id in (p.notes || {})) { const x = p.notes[id]; if (x && x.s === key && safeUrl(x.u)) out.push(Object.assign({ id, h }, x)); } });
  return out.sort((a, b) => (a.at || 0) - (b.at || 0));
}
const snappers = key => activeProfiles().filter(([h, p]) => p.snap && p.snap[key]).map(([h]) => h);
function notesLineHTML(s) {
  if (!isClass(s)) return "";
  const ns = notesOf(s.key), sn = snappers(s.key);
  const bits = [];
  if (sn.length) bits.push("📷 " + sn.map(h => esc(dispName(h))).join(", ") + " chụp slide");
  bits.push(ns.length ? ns.length + " link ảnh slide, ghi chép" : (s.past ? "Thêm ảnh slide, ghi chép" : "Ảnh slide, ghi chép"));
  return '<button type="button" class="link-btn notes-btn" data-notes="' + s.key + '">' + bits.join(" · ") + "</button>";
}

/* ================= events (lịch thi, hạn nộp) ================= */
const KIND = { thi: "Thi", bt: "Bài tập", ck: "Bài cuối kỳ", bc: "Báo cáo / tiểu luận", khac: "Khác" };
/* Bài đã nộp: lưu trong hồ sơ (evd). Dấu tích cũ lưu trên máy (bản trước) vẫn được tính. */
const myDone = () => Object.assign({}, store.get("khdl-ev-done", {}), P(me()).evd || {});
function untilText(ms) {
  const now = new Date(), due = new Date(ms);
  if (ms < now.getTime()) return { t: "Đã qua", cls: "past" };
  const days = Math.round((dayStart(due) - dayStart(now)) / 864e5);
  if (days === 0) return { t: "Hôm nay", cls: "urgent" };
  if (days === 1) return { t: "Ngày mai", cls: "urgent" };
  return { t: "Còn " + days + " ngày", cls: days <= 3 ? "urgent" : days <= 7 ? "soon" : "" };
}
/* Lịch thi, hạn nộp: của admin (khdl/state, own = "") và do thành viên thêm (hồ sơ người thêm, evs; own = mã người đó) */
function allEvents() {
  const old = STATE.events.filter(e => e && e.id).map(e => Object.assign({}, e, { own: "" }));
  const ids = new Set(old.map(x => x.id)), out = withAdminEdits(old, "evs");
  activeProfiles().forEach(([h, p]) => {
    for (const id in (p.evs || {})) {
      const e = p.evs[id];
      if (h === ADMIN_HASH && ids.has(id)) continue;
      if (e && !e.del && e.t && e.due) out.push(Object.assign({}, e, { id, own: h }));
    }
  });
  return out;
}
function eventsSorted(filter) {
  return allEvents().filter(e => e && e.due && (!filter || filter(e))).sort((a, b) => a.due - b.due);
}
const saveEvent = (own, id, item, msg) => saveItem("evs", new Set(STATE.events.map(x => x && x.id)), own, id, item, msg);
function evItem(e) {
  const u = untilText(e.due), done = !!myDone()[e.id], d = new Date(e.due);
  const c = C[e.c];
  return '<div class="ev ' + u.cls + (done ? " mine-done" : "") + '" style="--h:' + (c ? c.h : 210) + '">'
    + '<div class="ev-cd">' + esc(u.t) + "</div>"
    + '<div class="ev-b"><div class="st"><span class="tag kind">' + esc(KIND[e.k] || "Khác") + "</span>"
    + (c ? '<a href="#mon-' + e.c + '">' + esc(c.n) + "</a>" : "<span>Chung cả lớp</span>") + "</div>"
    + "<b>" + esc(e.t) + "</b>"
    + '<div class="st">' + (e.k === "thi" ? "Thi lúc " : "Hạn ") + DOW[d.getDay()].toLowerCase() + " " + fmt(d) + " · " + hm(d) + "</div>"
    + (e.note ? '<div class="note">' + esc(e.note) + "</div>" : "")
    + '<div class="acts">'
    + (safeUrl(e.u) ? '<a href="' + esc(safeUrl(e.u)) + '" target="_blank" rel="noopener">' + (e.k === "thi" ? "Xem chi tiết" : "Link nộp bài / đề bài") + "</a>" : "")
    + (e.k !== "thi" && u.cls !== "past" ? '<label class="row chk"><input type="checkbox" data-evdone="' + esc(e.id) + '"' + (done ? " checked" : "") + "> Mình đã nộp</label>" : "")
    + (canManage(e.own) ? '<button type="button" class="link-btn" data-ev-edit="' + esc(e.own) + "|" + esc(e.id) + '">Sửa</button><button type="button" class="link-btn danger" data-ev-del="' + esc(e.own) + "|" + esc(e.id) + '">Xóa</button>' : "")
    + "</div>" + (e.own ? '<div class="small muted">Thêm bởi ' + esc(dispName(e.own)) + "</div>" : "") + "</div></div>";
}
/* Kỳ thi trong lịch học kỳ (dải "Thi kết thúc học phần") cũng được đếm ngược */
function examBandsSoon(days) {
  const now = dayStart(new Date());
  return allBands().filter(b => b.kind === "exam").map(b => ({ b, d: Math.round((pd(b.from) - now) / 864e5) }))
    .filter(x => x.d >= 0 && x.d <= days);
}
const examBandHTML = x => '<div class="ev exam' + (x.d <= 7 ? " urgent" : "") + '"><div class="ev-cd">' + (x.d === 0 ? "Hôm nay" : "Còn " + x.d + " ngày") + '</div><div class="ev-b"><b>' + esc(x.b.text) + '</b><div class="st">' + fmt(pd(x.b.from)) + " – " + fmt(pd(x.b.to)) + "</div></div></div>";

/* ================= polls (bình chọn, đăng ký đề tài, chia nhóm) ================= */
/* Mỗi lựa chọn lưu kèm thời điểm chọn. Lựa chọn có giới hạn người thì ai chọn trước được giữ chỗ, người đến sau là dự bị. */
const pollOpen = p => !p.closed && !(p.close && Date.now() > p.close);
function pollVoters(p) {
  const by = p.opts.map(() => []);
  activeProfiles().forEach(([h, pr]) => {
    const v = pr.votes && pr.votes[p.id]; if (!v) return;
    p.opts.forEach((_, i) => { const t = v["o" + i]; if (t) by[i].push({ h, at: t }); });
  });
  by.forEach(list => list.sort((a, b) => a.at - b.at));
  return by;
}
const myVote = p => (P(me()).votes || {})[p.id] || {};
/* Bình chọn của admin (khdl/state, own = "") và của thành viên (trong hồ sơ người tạo, own = mã của người đó) */
function allPolls() {
  const old = STATE.polls.filter(p => p && p.id && Array.isArray(p.opts)).map(p => Object.assign({}, p, { own: "" }));
  const ids = new Set(old.map(x => x.id)), out = withAdminEdits(old, "polls");
  activeProfiles().forEach(([h, pr]) => {
    for (const id in (pr.polls || {})) {
      const p = pr.polls[id];
      if (h === ADMIN_HASH && ids.has(id)) continue;
      if (p && !p.del && p.q && Array.isArray(p.opts) && p.opts.length >= 2) out.push(Object.assign({}, p, { id, own: h }));
    }
  });
  return out;
}
/* Ai được sửa, xóa một mục: người tạo (dù đang đăng nhập admin hay thành viên), hoặc admin.
   own = "" là mục cũ admin tạo trong khdl/state: Quí sửa được dù đăng nhập kiểu nào (bản sửa ghi vào hồ sơ của Quí, xem saveItem). */
function canManage(own) {
  if (isAdmin()) return true;
  if (!own) return session.realAdmin || me() === ADMIN_HASH;
  return own === me();
}
/* Bình chọn cũ admin tạo trong khdl/state: chuyển sang hồ sơ của admin cho đồng bộ (phiếu đã chọn giữ nguyên vì cùng mã) */
let pollsMoving = false;
async function migrateAdminPolls() {
  if (pollsMoving || !session.realAdmin || me() !== ADMIN_HASH || !DB.profLoaded || !STATE.polls.length) return;
  pollsMoving = true;
  const m = {}, ed = P(ADMIN_HASH).polls || {};
  STATE.polls.forEach(p => {
    if (!p || !p.id) return;
    const e = ed[p.id];
    if (e && e.del) { m[p.id] = DEL; return; } /* đã xóa lúc đăng nhập dạng thành viên */
    const x = Object.assign({}, p, e || {}); delete x.id; delete x.own; m[p.id] = x;
  });
  if (await pwrite(ADMIN_HASH, { polls: m })) await patch({ polls: [] });
  pollsMoving = false;
}
const findPoll = (own, id) => allPolls().find(x => x.id === id && x.own === own);
const pendingPolls = () => allPolls().filter(p => pollOpen(p) && p.own !== me() && !Object.keys(myVote(p)).length).length;
/* Sửa bình chọn: của admin thì ghi vào khdl/state, của thành viên thì ghi vào hồ sơ người tạo */
const savePoll = (own, id, item, msg) => saveItem("polls", new Set(STATE.polls.map(x => x && x.id)), own, id, item, msg);
function pollHTML(p) {
  const by = pollVoters(p), mv = myVote(p), open = pollOpen(p), admin = canManage(p.own);
  const ref = esc(p.own) + "|" + esc(p.id);
  const voters = new Set(); by.forEach(l => l.forEach(x => voters.add(x.h)));
  const meta = [p.multi ? "Chọn nhiều" : "Chọn 1", p.cap ? "Tối đa " + p.cap + " người mỗi lựa chọn" : "", p.close ? (open ? "Hạn " + relTime(p.close) : "Đã hết hạn") : "", p.closed ? "Đã khóa" : "", voters.size + "/" + allMembers().length + " người đã chọn"].filter(Boolean);
  const total = Math.max(1, voters.size);
  return '<div class="poll card' + (open ? "" : " closed") + '" id="poll-' + esc(p.id) + '">'
    + '<div class="spread"><div><h3>' + esc(p.q) + "</h3>"
    + '<span class="small muted">Tạo bởi ' + esc(dispName(p.own || ADMIN_HASH) || "admin lớp") + (p.at ? ", " + relTime(p.at) : "") + "</span>"
    + (C[p.c] ? ' · <a class="small" href="#mon-' + p.c + '">' + esc(C[p.c].n) + "</a>" : "") + "</div>"
    + (admin ? '<div class="row"><button type="button" class="link-btn" data-poll-edit="' + ref + '">Sửa</button><button type="button" class="link-btn" data-poll-lock="' + ref + '">' + (p.closed ? "Mở lại" : "Khóa") + '</button><button type="button" class="link-btn danger" data-poll-del="' + ref + '">Xóa</button></div>' : "") + "</div>"
    + '<div class="st muted small">' + meta.map(esc).join(" · ") + "</div>"
    + (p.note ? '<p class="small" style="margin:0">' + esc(p.note) + "</p>" : "")
    + '<div class="opts-v">' + p.opts.map((o, i) => {
      const list = by[i], mine = !!mv["o" + i];
      const ok = p.cap ? list.slice(0, p.cap) : list, wait = p.cap ? list.slice(p.cap) : [];
      const full = p.cap && ok.length >= p.cap && !mine;
      const pct = Math.round(100 * list.length / total);
      return '<div class="ov' + (mine ? " mine" : "") + (full ? " full" : "") + '">'
        + '<button type="button" class="ov-b" data-vote="' + ref + "|" + i + '"' + (!open || full ? " disabled" : "") + ' aria-pressed="' + mine + '">'
        + '<span class="ov-bar" style="width:' + pct + '%"></span><span class="ov-t">' + (mine ? "✓ " : "") + esc(o) + "</span>"
        + '<span class="ov-n">' + (p.cap ? ok.length + "/" + p.cap : list.length) + (full ? " · đủ" : "") + "</span></button>"
        + (ok.length ? '<div class="ov-p">' + peopleHTML(ok.map(x => x.h)) + "</div>" : "")
        + (wait.length ? '<div class="ov-p wait">Dự bị (chọn sau khi đã đủ người, nên chọn lựa chọn khác): ' + wait.map(x => esc(dispName(x.h))).join(", ") + "</div>" : "")
        + "</div>";
    }).join("") + "</div></div>";
}
function pollsHTML() {
  const ps = allPolls().sort((a, b) => (pollOpen(b) - pollOpen(a)) || (b.at || 0) - (a.at || 0));
  return '<div class="spread"><h2>Bình chọn & đăng ký</h2><button type="button" class="primary" data-poll-new>+ Tạo bình chọn</button></div>'
    + '<p class="sub">Ai cũng tạo được: bình chọn, đăng ký đề tài (giới hạn số người mỗi đề tài) hoặc chia nhóm bài tập. Bấm vào lựa chọn để chọn, bấm lần nữa để bỏ. Cả lớp thấy ai chọn gì, và bình chọn mới hiện ở chuông thông báo.</p>'
    + (ps.length ? ps.map(pollHTML).join("") : '<p class="muted">Chưa có bình chọn nào.</p>');
}
function vote(own, pid, i) {
  const p = findPoll(own, pid); if (!p || !pollOpen(p)) return;
  const mv = myVote(p), key = "o" + i, mine = !!mv[key];
  if (!mine && p.cap) {
    const n = pollVoters(p)[i].length;
    if (n >= p.cap) { toast("Lựa chọn này đã đủ " + p.cap + " người."); return; }
  }
  const v = {};
  if (p.multi) v[key] = mine ? DEL : Date.now();
  else p.opts.forEach((_, j) => { v["o" + j] = j === i && !mine ? Date.now() : DEL; });
  pmine({ votes: { [pid]: v } });
}
function openPollEditor(own, id, preset) {
  const p = (id && findPoll(own, id)) || preset || { multi: false, cap: 0, opts: [] };
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-poll"><h3>' + (id ? "Sửa" : "Tạo") + " bình chọn</h3>"
    + '<label class="f" for="pl-q">Câu hỏi<input type="text" id="pl-q" value="' + esc(p.q || "") + '" placeholder="Ví dụ: Đăng ký đề tài tiểu luận Triết học" required></label>'
    + '<label class="f" for="pl-o">Các lựa chọn, mỗi dòng một lựa chọn<textarea id="pl-o" rows="6" placeholder="Đề tài 1: ...&#10;Đề tài 2: ...">' + esc((p.opts || []).join("\n")) + "</textarea></label>"
    + '<div class="grid-form">'
    + '<label class="f" for="pl-m">Kiểu<select id="pl-m"><option value="1"' + (!p.multi ? " selected" : "") + '>Mỗi người chọn 1</option><option value="n"' + (p.multi ? " selected" : "") + ">Chọn nhiều</option></select></label>"
    + '<label class="f" for="pl-cap">Tối đa mỗi lựa chọn (0 = không giới hạn)<input type="number" id="pl-cap" min="0" max="50" value="' + (p.cap || 0) + '"></label>'
    + '<label class="f" for="pl-close">Hạn chót (không bắt buộc)<input type="datetime-local" id="pl-close" value="' + (p.close ? toLocalInput(p.close) : "") + '"></label>'
    + '<label class="f" for="pl-c">Môn liên quan<select id="pl-c"><option value="">Không</option>' + courseOptions(p.c || "", false) + "</select></label></div>"
    + '<label class="f" for="pl-note">Ghi chú<input type="text" id="pl-note" value="' + esc(p.note || "") + '" placeholder="Ví dụ: Cô yêu cầu 3 người không trùng quá 1 đề tài"></label>'
    + (id ? '<p class="sub" style="margin:0">Lưu ý: đổi thứ tự hoặc xóa lựa chọn sẽ làm lệch các phiếu đã chọn. Chỉ nên sửa chữ hoặc thêm lựa chọn ở cuối.</p>' : "")
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="pl-close-btn">Hủy</button></div></form>';
  dlg.showModal();
  $("#pl-close-btn").addEventListener("click", () => dlg.close());
  $("#f-poll").addEventListener("submit", e => {
    e.preventDefault();
    const q = $("#pl-q").value.trim(), opts = $("#pl-o").value.split("\n").map(x => x.trim()).filter(Boolean).slice(0, 40);
    if (!q) { toast("Nhập câu hỏi."); return; }
    if (opts.length < 2) { toast("Cần ít nhất 2 lựa chọn."); return; }
    const item = { q, opts, multi: $("#pl-m").value === "n", cap: Math.max(0, +$("#pl-cap").value || 0),
      close: fromLocalInput($("#pl-close").value), c: $("#pl-c").value, note: $("#pl-note").value.trim(), closed: !!p.closed, at: p.at || Date.now() };
    dlg.close();
    /* Bình chọn mới lưu trong hồ sơ người tạo (kể cả admin), để đăng nhập kiểu nào cũng sửa, xóa được */
    savePoll(id ? own : me(), id || uid(), item, id ? "Đã sửa" : "Đã tạo bình chọn. Cả lớp sẽ thấy ở chuông thông báo.");
  });
}

/* ================= rủ nhau (ăn trưa, đặt nước, đi chung xe, thể thao…) ================= */
const PK = { an: ["🍚", "Ăn cùng"], nuoc: ["🧋", "Đặt nước"], quan: ["☕", "Đi quán"], xe: ["🚗", "Cho đi chung xe"], ke: ["🙋", "Cần đi ké"], tt: ["🏸", "Thể thao"], choi: ["⛰️", "Đi chơi"], khac: ["💬", "Khác"] };
function allPosts() {
  const out = [];
  activeProfiles().forEach(([h, p]) => { for (const id in (p.posts || {})) { const x = p.posts[id]; if (x && x.t) out.push(Object.assign({ id, h }, x)); } });
  return out;
}
const joinersOf = id => activeProfiles().filter(([h, p]) => p.joins && p.joins[id]).map(([h, p]) => ({ h, at: p.joins[id] })).sort((a, b) => a.at - b.at).map(x => x.h);
/* Lời rủ còn hiệu lực: chưa qua quá 3 giờ */
const livePosts = () => allPosts().filter(x => !x.when || x.when > Date.now() - 3 * 3600e3).sort((a, b) => (a.when || a.at) - (b.when || b.at));
function postHTML(x) {
  const k = PK[x.k] || PK.khac, js = joinersOf(x.id), mine = x.h === me(), joined = js.includes(me());
  const full = x.cap && js.length >= x.cap && !joined;
  return '<div class="post card">'
    + '<div class="post-h">' + avatarHTML(x.h, dispName(x.h), 32) + '<div><b>' + esc(dispName(x.h)) + '</b> <span class="muted">' + k[0] + " " + k[1] + "</span>"
    + '<div class="st muted small">' + (x.when ? relTime(x.when) : "Đăng " + relTime(x.at)) + (x.place ? " · " + esc(x.place) : "") + "</div></div></div>"
    + '<p class="post-t">' + esc(x.t) + "</p>"
    + (safeUrl(x.u) ? '<a class="small" href="' + esc(safeUrl(x.u)) + '" target="_blank" rel="noopener">Mở link</a>' : "")
    + '<div class="acts">'
    + (!mine ? (joined ? '<button type="button" class="sm" data-join="' + esc(x.id) + '">✓ Đã tham gia · Hủy</button>'
      : '<button type="button" class="sm primary" data-join="' + esc(x.id) + '"' + (full ? " disabled" : "") + ">" + (x.k === "xe" ? "Xin đi cùng" : x.k === "ke" ? "Mình chở được" : "Tham gia") + "</button>") : "")
    + '<span class="muted small">' + js.length + " người" + (x.cap ? " · " + (x.k === "xe" ? "còn " + Math.max(0, x.cap - js.length) + " chỗ" : "tối đa " + x.cap) : "") + "</span>"
    + (mine || isAdmin() ? '<button type="button" class="link-btn" data-post-edit="' + esc(x.h) + "|" + esc(x.id) + '">Sửa</button><button type="button" class="link-btn danger" data-post-del="' + esc(x.h) + "|" + esc(x.id) + '">Xóa</button>' : "")
    + "</div>" + (js.length ? peopleHTML(js) : "") + "</div>";
}
function postsHTML() {
  const live = livePosts();
  return '<div class="spread"><h2>Rủ nhau</h2><button type="button" class="primary" data-post-new>+ Rủ mọi người</button></div>'
    + '<p class="sub">Trưa nay ai ăn cơm cùng, đặt nước (dán link Google Sheet), đi quán khi được nghỉ, đi chung xe lên trường, cầu lông, gym, leo núi… Ai muốn thì bấm Tham gia. Lời rủ tự ẩn sau khi qua giờ hẹn 3 tiếng.</p>'
    + (live.length ? '<div class="posts">' + live.map(postHTML).join("") + "</div>" : '<p class="muted">Chưa có lời rủ nào. Bấm "Rủ mọi người" để bắt đầu.</p>');
}
function openPostEditor(owner, id) {
  const x = (id && P(owner).posts && P(owner).posts[id]) || { k: "an" };
  const dlg = $("#dlg");
  const defWhen = x.when ? toLocalInput(x.when) : toLocalInput(Math.ceil(Date.now() / 18e5) * 18e5);
  dlg.innerHTML = '<form method="dialog" id="f-post"><h3>' + (id ? "Sửa lời rủ" : "Rủ mọi người") + "</h3>"
    + '<label class="f" for="po-k">Loại<select id="po-k">' + Object.keys(PK).map(k => '<option value="' + k + '"' + (k === x.k ? " selected" : "") + ">" + PK[k][0] + " " + PK[k][1] + "</option>").join("") + "</select></label>"
    + '<label class="f" for="po-t">Nội dung<textarea id="po-t" rows="3" maxlength="300" placeholder="Ví dụ: Trưa nay ai ăn cơm gà gần cổng trường không?" required>' + esc(x.t || "") + "</textarea></label>"
    + '<div class="grid-form"><label class="f" for="po-w">Lúc nào<input type="datetime-local" id="po-w" value="' + esc(defWhen) + '"></label>'
    + '<label class="f" for="po-p">Ở đâu / đi từ đâu<input type="text" id="po-p" maxlength="80" value="' + esc(x.place || "") + '" placeholder="Ví dụ: Cổng trường, Tuy Phước"></label>'
    + '<label class="f" for="po-c">Số người tối đa / số chỗ trống<input type="number" id="po-c" min="0" max="99" value="' + (x.cap || 0) + '"></label></div>'
    + '<label class="f" for="po-u">Link (Google Sheet đặt nước, Google Maps…)<input type="url" id="po-u" value="' + esc(x.u || "") + '" placeholder="https://..."></label>'
    + '<div class="row"><button class="primary" type="submit">' + (id ? "Lưu" : "Đăng") + '</button><button type="button" id="po-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#po-close").addEventListener("click", () => dlg.close());
  $("#f-post").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#po-t").value.trim().slice(0, 300), u = $("#po-u").value.trim();
    if (!t) { toast("Nhập nội dung."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    const item = { k: $("#po-k").value, t, when: fromLocalInput($("#po-w").value), place: $("#po-p").value.trim().slice(0, 80), cap: Math.max(0, +$("#po-c").value || 0), u: safeUrl(u), at: x.at || Date.now() };
    dlg.close();
    pwrite(id ? owner : me(), { posts: { [id || uid()]: item } }, id ? "Đã sửa" : "Đã đăng. Cả lớp sẽ thấy ở tab Rủ nhau.");
  });
}

/* ================= chia tiền (quỹ lớp, đặt nước, quà thầy cô…) ================= */
/* Khoản thu lưu trong hồ sơ người thu (bills). Người phải trả tự bấm "Mình đã chuyển" (paid, trong hồ sơ của họ),
   người thu bấm "Xác nhận đã nhận" (bills[id].ok). Mã QR và số tài khoản của người thu lưu một lần trong hồ sơ (qr, acct). */
const money = n => (Math.round(n) || 0).toLocaleString("vi-VN") + "đ";
function allBills() {
  const out = [];
  activeProfiles().forEach(([h, p]) => {
    for (const id in (p.bills || {})) { const b = p.bills[id]; if (b && b.t && Array.isArray(b.ppl)) out.push(Object.assign({}, b, { id, own: h })); }
  });
  return out.sort((a, b) => (!!a.closed - !!b.closed) || (b.at || 0) - (a.at || 0));
}
const findBill = (own, id) => allBills().find(b => b.own === own && b.id === id);
function billStatus(b, h) {
  if (h === b.own) return "own";
  if ((b.ok || {})[h]) return "ok";
  if (((P(h).paid || {})[b.id])) return "sent";
  return "due";
}
const myDueBills = () => allBills().filter(b => !b.closed && b.ppl.includes(me()) && billStatus(b, me()) === "due");
const BST = { due: ["Chưa chuyển", "cancel"], sent: ["Đã chuyển, chờ xác nhận", "chg"], ok: ["Đã nhận", "offl"], own: ["Người thu", "self"] };
function billHTML(b) {
  const mine = b.own === me(), manage = mine || isAdmin(), ref = esc(b.own) + "|" + esc(b.id);
  const rows = b.ppl.filter(h => memberName(h)).map(h => ({ h, s: billStatus(b, h) }))
    .sort((x, y) => ["own", "due", "sent", "ok"].indexOf(x.s) - ["own", "due", "sent", "ok"].indexOf(y.s) || dispName(x.h).localeCompare(dispName(y.h), "vi"));
  const payers = rows.filter(r => r.s !== "own");
  const got = payers.filter(r => r.s === "ok").length, sent = payers.filter(r => r.s === "sent").length;
  const ms = billStatus(b, me()), meIn = b.ppl.includes(me()) && !mine;
  const pay = P(b.own), hasPay = AV_OK.test(pay.qr || "") || pay.acct;
  return '<div class="bill card' + (b.closed ? " closed" : "") + '" id="bill-' + esc(b.id) + '">'
    + '<div class="spread"><div><h3>' + esc(b.t) + "</h3>"
    + '<span class="small muted">Người thu: <b>' + esc(dispName(b.own)) + "</b> · " + relTime(b.at) + (b.closed ? " · Đã đóng" : "") + "</span></div>"
    + '<div class="bill-amt"><b>' + money(b.per) + "</b><span>mỗi người</span></div></div>"
    + (b.total ? '<div class="small muted">Tổng ' + money(b.total) + " chia " + b.ppl.length + " người</div>" : "")
    + (b.note ? '<p class="post-t small">' + linkify(b.note) + "</p>" : "")
    + (hasPay ? '<details class="bill-list"' + (mine ? " open" : "") + "><summary>Mã QR, số tài khoản của " + esc(dispName(b.own)) + "</summary>"
      + '<div class="bill-pay-in">' + (AV_OK.test(pay.qr || "") ? '<button type="button" class="news-img" data-qr-zoom="' + esc(b.own) + '" aria-label="Phóng to mã QR"><img src="' + pay.qr + '" alt="Mã QR chuyển khoản"></button>' : "")
      + (pay.acct ? '<p class="post-t small">' + esc(pay.acct) + "</p>" : "") + "</div></details>"
      : mine ? '<p class="small muted" style="margin:0">Chưa có mã QR, số tài khoản. Bấm Sửa để thêm.</p>' : "")
    + '<div class="bill-prog" aria-hidden="true"><span style="width:' + Math.round(100 * got / Math.max(1, payers.length)) + '%"></span></div>'
    + '<div class="small">Đã nhận <b>' + got + "/" + payers.length + "</b> người · " + money(got * b.per) + " / " + money(payers.length * b.per) + (sent ? " · " + sent + " người chờ xác nhận" : "") + "</div>"
    + (meIn && !b.closed ? '<div class="bill-me">'
      + (ms === "due" ? "<span>Bạn cần chuyển <b>" + money(b.per) + "</b> cho " + esc(dispName(b.own)) + "</span>"
        + (hasPay ? '<button type="button" class="sm" data-bill-pay="' + ref + '">Xem mã QR, số tài khoản</button>' : "")
        + '<button type="button" class="sm primary" data-bill-sent="' + ref + '">Mình đã chuyển</button>'
      : ms === "sent" ? "<span>Bạn đã báo chuyển. Chờ " + esc(dispName(b.own)) + ' xác nhận.</span><button type="button" class="link-btn" data-bill-sent="' + ref + '">Hủy báo chuyển</button>'
      : '<span class="tag offl">Đã nhận tiền của bạn</span>') + "</div>" : "")
    + '<details class="bill-list"' + (mine && !b.closed ? " open" : "") + "><summary>Danh sách " + rows.length + " người</summary><ul>"
    + rows.map(r => "<li>" + avatarHTML(r.h, dispName(r.h), 22) + "<span>" + esc(dispName(r.h)) + '</span><span class="tag ' + BST[r.s][1] + '">' + BST[r.s][0] + "</span>"
      + (mine && r.s !== "own" ? '<button type="button" class="link-btn small" data-bill-ok="' + ref + "|" + r.h + '">' + (r.s === "ok" ? "Bỏ xác nhận" : "Xác nhận đã nhận") + "</button>" : "") + "</li>").join("")
    + "</ul></details>"
    + (isAdmin() && (got || b.ppl.includes(b.own)) ? '<div><button type="button" class="sm" data-bill-fund="' + ref + '">' + (FUND.some(x => x.id === "bill_" + b.id) ? "✓ Đã vào sổ quỹ · Cập nhật số tiền" : "📒 Ghi số đã nhận vào sổ quỹ") + "</button></div>" : "")
    + (manage ? '<div class="acts"><button type="button" class="link-btn" data-bill-edit="' + ref + '">Sửa</button><button type="button" class="link-btn" data-bill-close="' + ref + '">' + (b.closed ? "Mở lại" : "Đóng khoản thu") + '</button><button type="button" class="link-btn danger" data-bill-del="' + ref + '">Xóa</button></div>' : "")
    + "</div>";
}
function billsHTML() {
  const bs = allBills(), due = myDueBills();
  const owe = due.reduce((s, b) => s + (b.per || 0), 0);
  const fr = fundRows();
  return billSeg("chia-tien") + (fr.length ? '<div class="strip"><span>Quỹ lớp còn ' + money(fr[fr.length - 1].bal) + '.</span> <a href="#so-quy">Xem sổ quỹ</a></div>' : "")
    + '<div class="spread"><h2>Chia tiền</h2><button type="button" class="primary" data-bill-new>+ Tạo khoản thu</button></div>'
    + '<p class="sub">Quỹ lớp, đặt nước, quà thầy cô, tiền in tài liệu… Người thu tạo khoản thu, mỗi người chuyển khoản rồi bấm "Mình đã chuyển", người thu bấm xác nhận khi đã nhận. Không ai phải dò sao kê hay nhắn hỏi từng người.</p>'
    + (due.length ? '<div class="strip"><span>Bạn còn ' + due.length + " khoản chưa chuyển, tổng " + money(owe) + ".</span></div>" : "")
    + (bs.length ? '<div class="bills">' + bs.map(billHTML).join("") + "</div>" : '<p class="muted">Chưa có khoản thu nào.</p>');
}
/* Xem mã QR, số tài khoản của người thu để chuyển khoản */
function openBillPay(b) {
  const pay = P(b.own), qr = AV_OK.test(pay.qr || "") ? pay.qr : "", memo = (dispName(me()) + " " + b.t).slice(0, 60);
  const dlg = $("#dlg");
  dlg.innerHTML = '<div class="dlg-body"><div class="dlg-h"><div><div class="eyebrow">' + esc(b.t) + "</div><h3>Chuyển " + money(b.per) + " cho " + esc(dispName(b.own)) + '</h3></div><button type="button" class="x big" id="bp-x" aria-label="Đóng">' + ICON.x + "</button></div>"
    + (qr ? '<img class="bill-qr" src="' + qr + '" alt="Mã QR chuyển khoản của ' + esc(dispName(b.own)) + '">' : "")
    + (pay.acct ? '<div class="bill-acct"><p class="post-t">' + esc(pay.acct) + '</p><button type="button" class="sm" id="bp-copy">Chép số tài khoản</button></div>' : "")
    + '<div class="bill-acct"><span class="small muted">Nội dung chuyển khoản gợi ý</span><b id="bp-memo">' + esc(memo) + '</b><button type="button" class="sm" id="bp-memo-copy">Chép nội dung</button></div>'
    + '<div class="row"><button type="button" class="primary" id="bp-sent">Mình đã chuyển</button><button type="button" id="bp-close">Đóng</button></div></div>';
  dlg.showModal();
  const copy = (t, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(msg), () => toast("Không chép được, hãy chép tay.")); };
  $("#bp-x").addEventListener("click", () => dlg.close());
  $("#bp-close").addEventListener("click", () => dlg.close());
  const cp = $("#bp-copy");
  if (cp) cp.addEventListener("click", () => { const m = String(pay.acct).match(/\d[\d\s.-]{5,}\d/); copy(m ? m[0].replace(/[\s.-]/g, "") : pay.acct, "Đã chép số tài khoản"); });
  $("#bp-memo-copy").addEventListener("click", () => copy(memo, "Đã chép nội dung"));
  $("#bp-sent").addEventListener("click", () => { pmine({ paid: { [b.id]: Date.now() } }, "Đã báo cho " + dispName(b.own)); dlg.close(); });
}
function openBillEditor(own, id) {
  const b = (id && findBill(own, id)) || { ppl: allMembers().map(m => m.h) };
  const owner = id ? own : me(), pay = P(owner);
  let qr = AV_OK.test(pay.qr || "") ? pay.qr : "";
  const isTotal = !!b.total, dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-bill"><h3>' + (id ? "Sửa khoản thu" : "Tạo khoản thu") + "</h3>"
    + '<label class="f" for="bl-t">Thu tiền gì<input type="text" id="bl-t" maxlength="80" value="' + esc(b.t || "") + '" placeholder="Ví dụ: Quỹ lớp HK1, Trà sữa thứ 7, Quà 20/11" required></label>'
    + '<div class="grid-form"><label class="f" for="bl-m">Cách tính<select id="bl-m"><option value="each"' + (isTotal ? "" : " selected") + '>Mỗi người một số tiền</option><option value="total"' + (isTotal ? " selected" : "") + ">Tổng tiền, chia đều</option></select></label>"
    + '<label class="f" for="bl-a"><span id="bl-a-l">' + (isTotal ? "Tổng tiền (đồng)" : "Mỗi người (đồng)") + '</span><input type="number" id="bl-a" min="1000" step="1000" inputmode="numeric" value="' + (isTotal ? b.total : b.per || "") + '" placeholder="50000" required></label></div>'
    + '<p class="small muted" id="bl-calc" style="margin:0"></p>'
    + '<fieldset class="bl-ppl"><legend class="eyebrow">Ai phải đóng <button type="button" class="link-btn" id="bl-all">Chọn tất cả</button> · <button type="button" class="link-btn" id="bl-none">Bỏ hết</button></legend>'
    + '<div class="bl-grid">' + allMembers().map(m => '<label for="bl-p-' + m.h.slice(0, 12) + '"><input type="checkbox" id="bl-p-' + m.h.slice(0, 12) + '" data-h="' + m.h + '"' + (b.ppl.includes(m.h) ? " checked" : "") + "> " + esc(m.n) + (m.h === owner ? " (người thu)" : "") + "</label>").join("") + "</div></fieldset>"
    + '<label class="f" for="bl-n">Ghi chú (không bắt buộc)<textarea id="bl-n" rows="2" maxlength="500" placeholder="Ví dụ: Hạn chuyển trước thứ 7. Bảng kê: https://docs.google.com/...">' + esc(b.note || "") + "</textarea></label>"
    + '<fieldset class="nw-links"><legend class="eyebrow">Thông tin nhận tiền của ' + (owner === me() ? "bạn" : esc(dispName(owner))) + " (lưu lại cho lần sau)</legend>"
    + '<label class="f" for="bl-acct">Ngân hàng, số tài khoản, tên chủ tài khoản<textarea id="bl-acct" rows="2" maxlength="200" placeholder="Ví dụ: Vietcombank 0123456789 NGUYEN VAN A">' + esc(pay.acct || "") + "</textarea></label>"
    + '<label class="f" for="bl-qr">Ảnh mã QR chuyển khoản (chụp màn hình từ app ngân hàng)<input type="file" id="bl-qr" accept="image/*"></label>'
    + '<div class="nw-prev" id="bl-qr-prev"></div></fieldset>'
    + '<p class="sub" style="margin:0">Số tài khoản và mã QR thì ai biết cách đọc dữ liệu của trang cũng thấy được, giống như khi bạn gửi vào nhóm Zalo.</p>'
    + '<div class="row"><button class="primary" type="submit">' + (id ? "Lưu" : "Tạo") + '</button><button type="button" id="bl-close">Hủy</button></div></form>';
  dlg.showModal();
  const ppl = () => $$("#f-bill input[data-h]").filter(x => x.checked).map(x => x.dataset.h);
  const perOf = () => { const a = Math.max(0, +$("#bl-a").value || 0), n = ppl().length; return $("#bl-m").value === "total" ? (n ? Math.ceil(a / n / 1000) * 1000 : 0) : a; };
  const calc = () => {
    const n = ppl().length, per = perOf(), payers = ppl().filter(h => h !== owner).length;
    $("#bl-a-l").textContent = $("#bl-m").value === "total" ? "Tổng tiền (đồng)" : "Mỗi người (đồng)";
    $("#bl-calc").textContent = n ? n + " người, mỗi người " + money(per) + (payers !== n ? " (người thu không phải chuyển)" : "") + ". Cần thu " + money(per * payers) + "." : "Chưa chọn ai.";
  };
  const drawQr = () => {
    $("#bl-qr-prev").innerHTML = qr ? '<span class="nw-th"><img src="' + qr + '" alt="Mã QR"><button type="button" class="x" id="bl-qr-rm" aria-label="Bỏ mã QR">×</button></span>' : "";
    const rm = $("#bl-qr-rm"); if (rm) rm.addEventListener("click", () => { qr = ""; drawQr(); });
  };
  drawQr(); calc();
  ["#bl-m", "#bl-a"].forEach(s => $(s).addEventListener("input", calc));
  $$("#f-bill input[data-h]").forEach(x => x.addEventListener("change", calc));
  $("#bl-all").addEventListener("click", () => { $$("#f-bill input[data-h]").forEach(x => (x.checked = true)); calc(); });
  $("#bl-none").addEventListener("click", () => { $$("#f-bill input[data-h]").forEach(x => (x.checked = false)); calc(); });
  $("#bl-close").addEventListener("click", () => dlg.close());
  $("#bl-qr").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { qr = await shrinkPhoto(f, 100000); drawQr(); toast("Đã thêm mã QR. Bấm Lưu để lưu lại."); }
    catch (ex) { toast(ex && ex.message === "too big" ? "Ảnh quá lớn. Hãy cắt ảnh chỉ còn phần mã QR rồi thử lại." : "Không đọc được ảnh này. Thử ảnh JPG hoặc PNG khác."); }
  });
  $("#f-bill").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#bl-t").value.trim().slice(0, 80), a = Math.round(+$("#bl-a").value || 0), ps = ppl();
    if (!t) { toast("Nhập tên khoản thu."); return; }
    if (a < 1000) { toast("Nhập số tiền, ví dụ 50000."); return; }
    if (!ps.length) { toast("Chọn ít nhất 1 người."); return; }
    const total = $("#bl-m").value === "total";
    const item = { t, per: perOf(), total: total ? a : DEL, ppl: ps, note: $("#bl-n").value.trim().slice(0, 500), at: b.at || Date.now() };
    const acct = $("#bl-acct").value.trim().slice(0, 200);
    dlg.close();
    pwrite(owner, { bills: { [id || uid()]: item }, acct: acct || DEL, qr: qr || DEL }, id ? "Đã sửa" : "Đã tạo. Những người cần đóng sẽ thấy ở chuông thông báo.");
  });
}

/* ================= sổ quỹ lớp (thủ quỹ ghi thu chi, cả lớp cùng xem) ================= */
/* Mỗi lần thu, chi là một tài liệu fund/{id}. Ai trong lớp cũng thêm được, nhưng chỉ admin sửa, xóa được:
   firestore.rules chặn trên máy chủ, không chỉ ẩn nút. Gõ sai thì nhắn admin sửa, dòng đó sẽ hiện "đã sửa". */
const FK = { chi: ["📤", "Khoản chi"], thu: ["📥", "Khoản thu"] };
/* Cũ trước, mới sau, để cộng dồn ra số dư sau từng dòng */
const fundRows = () => {
  let bal = 0;
  return FUND.filter(x => FK[x.k] && x.amt > 0 && /^\d{4}-\d{2}-\d{2}$/.test(x.d || ""))
    .sort((a, b) => a.d.localeCompare(b.d) || a.at - b.at)
    .map(x => { bal += x.k === "thu" ? x.amt : -x.amt; return Object.assign({}, x, { bal }); });
};
const fundSum = (rows, k) => rows.reduce((s, x) => s + (x.k === k ? x.amt : 0), 0);
const billSeg = cur => '<nav class="seg" aria-label="Chia tiền">' + [["chia-tien", "Khoản thu từng người"], ["so-quy", "Sổ quỹ lớp"]]
  .map(([id, n]) => '<a href="#' + id + '"' + (id === cur ? ' aria-current="page"' : "") + ">" + n + "</a>").join("") + "</nav>";
function fundRowHTML(x) {
  const info = [x.who ? (x.k === "chi" ? "Chi cho: " : "Từ: ") + esc(x.who) : "", x.note ? linkify(x.note) : "",
    x.ri ? '<button type="button" class="link-btn" data-receipt="' + esc(x.id) + '">🧾 Ảnh hóa đơn</button>' : "",
    safeUrl(x.u) ? '<a href="' + esc(safeUrl(x.u)) + '" target="_blank" rel="noopener">Link hóa đơn</a>' : ""].filter(Boolean).join(" · ");
  return '<li class="fd ' + x.k + '"><div class="fd-b"><div class="small muted">' + fmt(pd(x.d)) + "</div><b>" + esc(x.t) + "</b>"
    + (info ? '<div class="small">' + info + "</div>" : "")
    + '<div class="small muted">Ghi bởi ' + esc(dispName(x.h) || "Thành viên cũ") + ", " + fmtTime(x.at) + (x.ed ? " · admin đã sửa " + fmtTime(x.ed) : "") + "</div>"
    + (isAdmin() ? '<div class="row small"><button type="button" class="link-btn" data-fund-edit="' + esc(x.id) + '">Sửa</button><button type="button" class="link-btn danger" data-fund-del="' + esc(x.id) + '">Xóa</button></div>' : "")
    + '</div><div class="fd-a"><b>' + (x.k === "thu" ? "+" : "−") + money(x.amt) + '</b><span class="small muted">Còn ' + money(x.bal) + "</span></div></li>";
}
function fundHTML() {
  const head = billSeg("so-quy") + '<div class="spread"><h2>Sổ quỹ lớp</h2>';
  if (DB.denied.has("fund")) return head + '</div><p class="muted">Sổ quỹ chưa bật. Admin cần dán lại file firestore.rules mới trên Firebase.</p>';
  const rows = fundRows(), thu = fundSum(rows, "thu"), chi = fundSum(rows, "chi"), left = thu - chi;
  return head + '<div class="row">' + (rows.length ? '<button type="button" data-fund-xls>⬇ Excel</button>' : "") + '<button type="button" data-fund-new="thu">+ Ghi khoản thu</button><button type="button" class="primary" data-fund-new="chi">+ Ghi khoản chi</button></div></div>'
    + '<p class="sub">Tiền quỹ thu vào, chi ra bao nhiêu, còn lại bao nhiêu, cả lớp cùng xem. Ai cũng ghi được và mỗi dòng đều hiện tên người ghi. <b>Chỉ admin sửa hoặc xóa được</b>, nên ghi nhầm thì nhắn ' + esc(dispName(ADMIN_HASH) || "admin") + ".</p>"
    + '<div class="stats fund-stats"><div><b>' + money(thu) + "</b><span>đã thu</span></div><div><b>" + money(chi) + '</b><span>đã chi</span></div><div class="' + (left < 0 ? "neg" : "left") + '"><b>' + money(left) + "</b><span>" + (left < 0 ? "quỹ đang âm" : "còn lại") + "</span></div></div>"
    + (rows.length ? '<ul class="fund card">' + rows.reverse().map(fundRowHTML).join("") + "</ul>" : '<p class="muted">Chưa có khoản nào.</p>');
}
/* preset: điền sẵn từ một khoản thu ở tab Chia tiền (id cố định theo khoản thu, nên ghi lần 2 là cập nhật, không bị cộng hai lần) */
function openFundEditor(kind, id, preset) {
  if (me() === ADMIN_HASH && !session.realAdmin) { toast("Bạn là admin: bấm \"Đăng nhập admin\" ở góc trên để ghi sổ quỹ."); return; }
  const old = (id && FUND.find(x => x.id === id)) || null;
  const x = Object.assign({ k: kind, d: ymd(new Date()) }, old || {}, preset || {});
  const dlg = $("#dlg"), chi = x.k === "chi";
  dlg.innerHTML = '<form method="dialog" id="f-fund"><h3>' + (old ? "Sửa " + FK[x.k][1].toLowerCase() : "Ghi " + FK[x.k][1].toLowerCase()) + "</h3>"
    + '<label class="f" for="fd-t">' + (chi ? "Chi cho việc gì" : "Thu từ việc gì") + '<input type="text" id="fd-t" maxlength="120" value="' + esc(x.t || "") + '" placeholder="' + (chi ? "Ví dụ: Nước uống buổi 09/01, In tài liệu Triết" : "Ví dụ: Quỹ lớp HK1") + '" required></label>'
    + '<div class="grid-form"><label class="f" for="fd-a">Số tiền (đồng)<input type="number" id="fd-a" min="1" max="1000000000" step="1" inputmode="numeric" value="' + (x.amt || "") + '" placeholder="150000" required></label>'
    + '<label class="f" for="fd-d">Ngày ' + (chi ? "chi" : "thu") + '<input type="date" id="fd-d" value="' + esc(x.d) + '" required></label></div>'
    + '<p class="small muted" id="fd-calc" style="margin:0"></p>'
    + '<label class="f" for="fd-w">' + (chi ? "Đưa tiền cho ai, mua ở đâu" : "Nhận từ ai") + ' (không bắt buộc)<input type="text" id="fd-w" maxlength="80" value="' + esc(x.who || "") + '"></label>'
    + '<label class="f" for="fd-img">Ảnh hóa đơn (không bắt buộc)<input type="file" id="fd-img" accept="image/*"></label><div class="nw-prev" id="fd-prev"></div>'
    + '<label class="f" for="fd-u">Hoặc link hóa đơn<input type="url" id="fd-u" value="' + esc(x.u || "") + '" placeholder="https://drive.google.com/..."></label>'
    + '<label class="f" for="fd-n">Ghi chú (không bắt buộc)<input type="text" id="fd-n" maxlength="300" value="' + esc(x.note || "") + '"></label>'
    + (isAdmin() ? "" : '<p class="sub" style="margin:0">Kiểm tra kỹ trước khi lưu: sau khi lưu chỉ admin sửa, xóa được.</p>')
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="fd-close">Hủy</button></div></form>';
  dlg.showModal();
  let img; /* undefined = giữ nguyên, null = bỏ ảnh, chuỗi = ảnh mới */
  const prev = () => {
    const has = img || (img === undefined && old && old.ri);
    $("#fd-prev").innerHTML = has ? '<span class="nw-th">' + (img ? '<img src="' + img + '" alt="Hóa đơn">' : '<span class="small muted">Đang có ảnh hóa đơn</span>') + '<button type="button" class="x" id="fd-rm" aria-label="Bỏ ảnh">×</button></span>' : "";
    const rm = $("#fd-rm"); if (rm) rm.addEventListener("click", () => { img = old && old.ri ? null : undefined; $("#fd-img").value = ""; prev(); });
  };
  prev();
  $("#fd-img").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0], go = $('#f-fund [type="submit"]'); if (!f) return;
    go.disabled = true;
    try { img = await shrinkPhoto(f, 200000); prev(); } catch (ex) { toast("Không đọc được ảnh này. Thử ảnh JPG hoặc PNG khác."); }
    go.disabled = false;
  });
  const calc = () => { const a = +$("#fd-a").value || 0; $("#fd-calc").textContent = a ? "= " + money(a) : ""; };
  calc();
  $("#fd-a").addEventListener("input", calc);
  $("#fd-close").addEventListener("click", () => dlg.close());
  $("#f-fund").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#fd-t").value.trim().slice(0, 120), amt = Math.round(+$("#fd-a").value || 0), d = $("#fd-d").value, u = $("#fd-u").value.trim();
    if (!t) { toast("Nhập nội dung."); return; }
    if (amt < 1 || amt > 1e9) { toast("Số tiền chưa đúng."); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { toast("Chọn ngày."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    const item = { h: old ? old.h : me(), k: x.k, t, amt, d, who: $("#fd-w").value.trim().slice(0, 80), u: safeUrl(u), note: $("#fd-n").value.trim().slice(0, 300), at: old ? old.at : Date.now() };
    if (old) item.ed = Date.now();
    if (img) item.ri = true; else if (img === null) item.ri = false;
    dlg.close();
    fundWrite(id || uid(), item, img, old ? "Đã sửa" : "Đã ghi vào sổ quỹ. Cả lớp thấy ở chuông thông báo.");
  });
}
/* Chuyển tiền đã nhận của một khoản thu vào sổ quỹ. Người thu cũng đóng phần mình nên cộng luôn phần đó. */
function billToFund(b) {
  const n = b.ppl.filter(h => memberName(h) && ["ok", "own"].includes(billStatus(b, h))).length;
  openFundEditor("thu", "bill_" + b.id, { t: b.t, amt: n * b.per, note: n + "/" + b.ppl.length + " người × " + money(b.per) });
}

/* ================= xuất sổ quỹ ra Excel ================= */
/* Tự dựng file .xlsx (một file zip không nén chứa XML), không cần thư viện ngoài.
   Ô là số, chữ, hoặc { v, s, f }: s = kiểu (1 đậm, 2 tiền, 3 ngày, 4 tiền đậm), f = công thức. */
function xlsxBlob(rows, widths) {
  const enc = new TextEncoder();
  const X = s => esc(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ""));
  const col = i => String.fromCharCode(65 + i);
  const cell = (c, r, i) => {
    if (c === "" || c == null) return "";
    const o = typeof c === "object" ? c : { v: c }, ref = ' r="' + col(i) + (r + 1) + '"' + (o.s ? ' s="' + o.s + '"' : "");
    return typeof o.v === "number" ? "<c" + ref + ">" + (o.f ? "<f>" + o.f + "</f>" : "") + "<v>" + o.v + "</v></c>"
      : "<c" + ref + ' t="inlineStr"><is><t xml:space="preserve">' + X(o.v) + "</t></is></c>";
  };
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/", M = NS + "spreadsheetml/2006/main", RD = NS + "officeDocument/2006/relationships", CT = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
  const xf = (n, f) => '<xf numFmtId="' + n + '" fontId="' + f + '" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>';
  const files = {
    "[Content_Types].xml": H + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + CT + 'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/></Types>',
    "_rels/.rels": H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + RD + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": H + '<workbook xmlns="' + M + '" xmlns:r="' + RD + '"><sheets><sheet name="Sổ quỹ" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + RD + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + RD + '/styles" Target="styles.xml"/></Relationships>',
    "xl/styles.xml": H + '<styleSheet xmlns="' + M + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">' + xf(0, 0) + xf(0, 1) + xf(3, 0) + xf(164, 0) + xf(3, 1) + "</cellXfs></styleSheet>",
    "xl/worksheets/sheet1.xml": H + '<worksheet xmlns="' + M + '"><cols>' + widths.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join("") + "</cols><sheetData>"
      + rows.map((r, n) => '<row r="' + (n + 1) + '">' + r.map((c, i) => cell(c, n, i)).join("") + "</row>").join("") + "</sheetData></worksheet>"
  };
  const crc = b => { let c = -1; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xEDB88320 : 0); } return (c ^ -1) >>> 0; };
  const le = (...p) => { const o = []; p.forEach(([v, n]) => { for (let i = 0; i < n; i++) o.push((v >>> (8 * i)) & 255); }); return new Uint8Array(o); };
  const body = [], dir = []; let at = 0, dirLen = 0; const names = Object.keys(files);
  names.forEach(name => {
    const nm = enc.encode(name), d = enc.encode(files[name]);
    /* 0x0800: tên file dạng UTF-8 · 0x0021: ngày 01/01/1980 */
    const common = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x0021, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [nm.length, 2], [0, 2]];
    const a = le([0x04034b50, 4], ...common), b = le([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]);
    body.push(a, nm, d); dir.push(b, nm); at += a.length + nm.length + d.length; dirLen += b.length + nm.length;
  });
  return new Blob([...body, ...dir, le([0x06054b50, 4], [0, 2], [0, 2], [names.length, 2], [names.length, 2], [dirLen, 4], [at, 4], [0, 2])], { type: CT + "sheet" });
}
function exportFund() {
  const rows = fundRows(); if (!rows.length) { toast("Sổ quỹ chưa có khoản nào."); return; }
  const B = v => ({ v, s: 1 }), m = v => ({ v, s: 2 }), HEAD = 4, a = HEAD + 1, z = HEAD + rows.length;
  const thu = fundSum(rows, "thu"), chi = fundSum(rows, "chi");
  const serial = d => { const t = pd(d); return Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(1899, 11, 30)) / 864e5); };
  const out = [[B("Sổ quỹ lớp Thạc sĩ KHDL"), "", "Xuất lúc " + fmtTime(Date.now())],
    [B("Tổng"), "", "", { v: thu, s: 4, f: "SUM(D" + a + ":D" + z + ")" }, { v: chi, s: 4, f: "SUM(E" + a + ":E" + z + ")" }, { v: thu - chi, s: 4, f: "D2-E2" }], [],
    ["Ngày", "Loại", "Nội dung", "Thu", "Chi", "Còn lại", "Chi cho / nhận từ", "Ghi chú", "Hóa đơn", "Ghi bởi", "Ghi lúc", "Admin sửa lúc"].map(B)]
    .concat(rows.map(x => [{ v: serial(x.d), s: 3 }, x.k === "thu" ? "Thu" : "Chi", x.t, x.k === "thu" ? m(x.amt) : "", x.k === "chi" ? m(x.amt) : "", m(x.bal), x.who || "", x.note || "",
      [x.ri ? "Có ảnh trên trang" : "", x.u || ""].filter(Boolean).join(" · "), dispName(x.h) || "Thành viên cũ", fmtTime(x.at), x.ed ? fmtTime(x.ed) : ""]));
  const el = document.createElement("a"); el.href = URL.createObjectURL(xlsxBlob(out, [12, 7, 36, 13, 13, 13, 24, 30, 24, 12, 17, 17]));
  el.download = "so-quy-" + ymd(new Date()) + ".xlsx"; el.click(); setTimeout(() => URL.revokeObjectURL(el.href), 10000);
}
/* Ảnh hóa đơn nằm riêng ở receipts/{mã dòng sổ quỹ}, chỉ tải khi bấm xem để mở trang không bị nặng.
   Dòng sổ và ảnh ghi cùng một lượt: img = ảnh mới, null = bỏ ảnh, undefined = giữ nguyên. item = null là xóa dòng. */
async function fundWrite(id, item, img, msg) {
  const lg = logOf(logCol, "fund", id, item);
  try {
    if (DB.mode === "firebase") {
      const b = DB.fs.batch(), f = DB.fs.collection("fund").doc(id), r = DB.fs.collection("receipts").doc(id);
      if (item) b.set(f, item, { merge: true }); else b.delete(f);
      if (img) b.set(r, { img, at: Date.now() }); else if (img === null) b.delete(r);
      await b.commit(); writeLog(lg);
    } else {
      const rs = store.get("khdl-demo-receipts", {});
      if (img) rs[id] = { img }; else if (img === null) delete rs[id];
      store.set("khdl-demo-receipts", rs); return colWrite("fund", id, item, msg);
    }
    toast(msg);
  } catch (e) { saveErr(e); }
}
async function openReceipt(id) {
  const x = FUND.find(y => y.id === id); if (!x) return;
  try {
    const d = DB.mode === "firebase" ? (await DB.fs.collection("receipts").doc(id).get()).data() : store.get("khdl-demo-receipts", {})[id];
    if (d && AV_OK.test(d.img || "")) openLightbox(d.img, "Hóa đơn: " + x.t + " · " + money(x.amt)); else toast("Không tìm thấy ảnh hóa đơn.");
  } catch (e) { console.error(e); toast("Không tải được ảnh. Kiểm tra mạng rồi thử lại."); }
}

/* ================= trực nhật (admin bật ở tab Quản lý) ================= */
/* khdl/state.duty: n (số người mỗi ngày), tasks (việc cần làm), days { "YYYY-MM-DD": [mã người] }: phần admin chia.
   Thành viên thêm người thì lưu ở hồ sơ người thêm: dua { "YYYY-MM-DD": [mã người] }. Danh sách trực = gộp cả hai.
   Lưu hẳn từng ngày thay vì tính xoay vòng, để lịch học đổi thì người đã được phân công không bị xáo. */
const featOn = k => !!STATE.features[k];
const duaOf = (h, d) => { const x = (P(h).dua || {})[d]; return Array.isArray(x) ? x.filter(y => memberName(y)) : []; };
const dutyAdded = d => Array.from(new Set(activeProfiles().flatMap(([h]) => duaOf(h, d))));
const dutyAdmin = d => ((STATE.duty.days || {})[d] || []).filter(h => memberName(h));
const dutyOf = d => Array.from(new Set(dutyAdmin(d).concat(dutyAdded(d))));
const dutyDays = () => Array.from(new Set(Object.keys(STATE.duty.days || {}).concat(activeProfiles().flatMap(([, p]) => Object.keys(p.dua || {}))))).sort();
/* Các ngày học trên lớp từ hôm nay trở đi: [["2027-01-09", [buổi, buổi]], …] */
function classDays() {
  const m = {}, t = ymd(new Date());
  allSessions().forEach(s => { const d = ymd(s.at); if (s.mode === "off" && s.c && d >= t) (m[d] = m[d] || []).push(s); });
  return Object.entries(m);
}
function autoDuty(reset) {
  const n = STATE.duty.n || 2, t = ymd(new Date()), cnt = {}, last = {}, days = {};
  const mem = allMembers().map(m => m.h); mem.forEach(h => { cnt[h] = 0; last[h] = ""; });
  /* Chia lại từ đầu thì bỏ phần admin đã chia, giữ người do thành viên thêm */
  const base = d => reset && d >= t ? dutyAdded(d) : dutyOf(d);
  if (reset) Object.keys(STATE.duty.days || {}).forEach(d => { if (d >= t) days[d] = DEL; });
  dutyDays().forEach(d => { base(d).forEach(h => { if (h in cnt) { cnt[h]++; if (d > last[h]) last[h] = d; } }); });
  let k = 0;
  for (const [d, ss] of classDays().slice(0, 10)) {
    const have = base(d), need = n - have.length;
    if ((!reset && dutyAdmin(d).length) || need <= 0) continue;
    /* Bỏ người đã báo vắng hôm đó; ưu tiên người trực ít nhất, rồi người lâu chưa trực nhất */
    const away = new Set(ss.flatMap(s => absList(s.key).map(x => x.h)));
    const pick = mem.filter(h => !away.has(h) && !have.includes(h)).sort((a, b) => cnt[a] - cnt[b] || last[a].localeCompare(last[b])).slice(0, need);
    if (!pick.length) continue;
    pick.forEach(h => { cnt[h]++; last[h] = d; }); days[d] = pick; k++;
  }
  if (!k && !Object.keys(days).length) { toast("Các ngày học sắp tới đều đã có người trực."); return; }
  patch({ duty: { days } }, "Đã chia trực nhật cho " + k + " ngày");
}
const dayName = d => { const t = pd(d); return DOW[t.getDay()] + " " + fmtShort(t); };
function dutyHTML() {
  const ad = isAdmin(), D = STATE.duty, t = ymd(new Date()), up = classDays(), have = new Set(up.map(x => x[0]));
  /* Ngày đã phân công nhưng lịch học đổi (nghỉ, online) thì vẫn hiện để biết */
  const all = up.slice(0, 10).concat(dutyDays().filter(d => !have.has(d) && d >= ymd(addD(new Date(), -14)) && dutyOf(d).length).map(d => [d, []])).sort((a, b) => a[0].localeCompare(b[0]));
  const cnt = {}; dutyDays().forEach(d => dutyOf(d).forEach(h => (cnt[h] = (cnt[h] || 0) + 1)));
  return "<h2>Trực nhật</h2>" + (D.tasks ? '<div class="card"><div class="eyebrow">Việc cần làm</div><p class="post-t">' + linkify(D.tasks) + "</p></div>" : "")
    + (ad ? '<form id="f-duty" class="card panel"><div class="grid-form"><label class="f" for="du-n">Số người mỗi ngày<input type="number" id="du-n" min="1" max="10" value="' + (D.n || 2) + '"></label>'
      + '<label class="f" for="du-t">Việc cần làm<textarea id="du-t" rows="2" maxlength="500" placeholder="Ví dụ: Lau bảng, mang nước cho thầy cô, tắt quạt và máy chiếu">' + esc(D.tasks || "") + "</textarea></label></div>"
      + '<div class="row"><button type="submit">Lưu</button><button type="button" class="primary" id="du-auto">Chia các ngày còn trống</button><button type="button" id="du-reset">Chia lại từ đầu</button></div></form>' : "")
    + (all.length ? '<div class="evs">' + all.map(([d, ss]) => {
      const ps = dutyOf(d), mine = ps.includes(me()), done = ps.filter(h => (P(h).dty || {})[d]);
      return '<div class="ev' + (d < t ? " past" : "") + '"><div class="ev-cd">' + dayName(d) + '</div><div class="ev-b"><div class="small muted">'
        + (ss.length ? esc(Array.from(new Set(ss.map(s => C[s.c].n + (s.room ? " · " + s.room : "")))).join(", ")) : d < t ? "Đã qua" : "Không còn buổi trên lớp") + "</div>"
        + (ps.length ? peopleHTML(ps) : '<span class="muted">Chưa phân công</span>') + (done.length ? '<div class="small">✓ Đã trực: ' + done.map(h => esc(dispName(h))).join(", ") + "</div>" : "")
        + '<div class="acts">' + (mine && d <= t ? '<button type="button" class="link-btn" data-duty-done="' + d + '">' + (done.includes(me()) ? "Bỏ đánh dấu" : "✓ Mình đã trực") + "</button>" : "")
        + (ad ? '<button type="button" class="link-btn" data-duty-edit="' + d + '">Đổi người</button>' : d >= t ? '<button type="button" class="link-btn" data-duty-add="' + d + '">' + (duaOf(me(), d).length ? "Sửa người mình thêm" : "+ Thêm người trực") + "</button>" : "") + "</div></div></div>";
    }).join("") + "</div>" : '<p class="muted">Chưa có buổi học trên lớp nào sắp tới.</p>')
    + (Object.keys(cnt).length ? '<p class="small muted">Số ngày được phân công: ' + allMembers().map(m => esc(m.n) + " " + (cnt[m.h] || 0)).join(" · ") + "</p>" : "");
}
function openDutyEditor(d) {
  const cur = dutyOf(d), dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-du"><h3>Trực nhật ' + dayName(d) + '</h3><div class="bl-grid">'
    + allMembers().map(m => '<label><input type="checkbox" data-h="' + m.h + '"' + (cur.includes(m.h) ? " checked" : "") + "> " + esc(m.n) + "</label>").join("")
    + '</div><div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="du-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#du-close").addEventListener("click", () => dlg.close());
  $("#f-du").addEventListener("submit", e => {
    e.preventDefault(); const hs = $$("#f-du input:checked").map(x => x.dataset.h); dlg.close();
    /* Admin chốt danh sách: gom về phần của admin, bỏ các phần thành viên đã thêm cho ngày này */
    patch({ duty: { days: { [d]: hs.length ? hs : DEL } } }, "Đã lưu").then(ok => { if (ok) activeProfiles().forEach(([h]) => { if (duaOf(h, d).length) pwrite(h, { dua: { [d]: DEL } }); }); });
  });
}
/* Thành viên thêm người trực (kể cả chính mình). Người do admin hoặc bạn khác thêm thì không bỏ được ở đây */
function openDutyAdd(d) {
  const mine = duaOf(me(), d), fixed = new Set(dutyAdmin(d).concat(activeProfiles().filter(([h]) => h !== me()).flatMap(([h]) => duaOf(h, d))));
  const free = allMembers().filter(m => !fixed.has(m.h));
  simpleDialog("Trực nhật " + dayName(d), (fixed.size ? '<p class="sub" style="margin:0">Đã có: ' + Array.from(fixed).map(h => esc(dispName(h))).join(", ") + "</p>" : "")
    + (free.length ? '<div class="bl-grid">' + free.map(m => '<label><input type="checkbox" data-h="' + m.h + '"' + (mine.includes(m.h) ? " checked" : "") + "> " + esc(m.n) + (m.h === me() ? " (mình)" : "") + "</label>").join("") + "</div>" : '<p class="muted">Cả lớp đều đã có tên.</p>'), "Lưu", () => {
    const hs = $$("#dlg [data-h]:checked").map(x => x.dataset.h);
    if (hs.length || mine.length) pmine({ dua: { [d]: hs.length ? hs : DEL } }).then(ok => { if (ok) { toast("Đã lưu"); renderSoon(); } });
  });
}

/* ================= album kỷ niệm (admin bật ở tab Quản lý) ================= */
/* album/{id}: mỗi ảnh (nén) hoặc mỗi link album một tài liệu. Chỉ tải khi mở tab, mỗi lần 40 mục, để không tốn lượt đọc. */
let albUnsub = null, albLimit = 40, albG = "";
function syncAlbum(more) {
  if (DB.mode !== "firebase") return;
  const want = featOn("album") && currentTab() === "album";
  if (albUnsub && (!featOn("album") || more)) { albUnsub(); albUnsub = null; if (!more) ALBUM = []; }
  /* Bị từ chối thì thôi, đợi người dùng mở lại tab, không thử lại liên tục */
  if (want && !albUnsub && !DB.denied.has("album")) albUnsub = DB.fs.collection("album").orderBy("at", "desc").limit(albLimit).onSnapshot(qs => {
    const l = []; qs.forEach(d => l.push(Object.assign({}, d.data(), { id: d.id }))); DB.denied.delete("album"); setCol("album", l);
  }, err => { console.error(err); albUnsub = null; if (err.code === "permission-denied") DB.denied.add("album"); renderSoon(); });
}
function albumHTML() {
  if (DB.denied.has("album")) return '<h2>Album kỷ niệm</h2><p class="muted">Album chưa dùng được. Admin cần dán lại file firestore.rules mới trên Firebase.</p>';
  const gs = Array.from(new Set(ALBUM.map(x => x.g).filter(Boolean)));
  if (albG && !gs.includes(albG)) albG = "";
  const show = ALBUM.filter(x => !albG || x.g === albG), by = {};
  show.forEach(x => (by[x.g || ""] = by[x.g || ""] || []).push(x));
  const chip = (v, n) => '<button type="button" class="preset" data-alb-g="' + esc(v) + '" aria-pressed="' + (v === albG) + '">' + esc(n) + "</button>";
  const cap = x => '<div class="small">' + (x.t ? esc(x.t) + " · " : "") + '<span class="muted">' + esc(dispName(x.h)) + ", " + fmt(new Date(x.at)) + "</span>"
    + (isAdmin() ? ' <button type="button" class="link-btn danger" data-alb-del="' + esc(x.id) + '">Xóa</button>' : "") + "</div>";
  return '<div class="spread"><h2>Album kỷ niệm</h2><button type="button" class="primary" data-alb-new>+ Thêm ảnh</button></div>'
    + '<p class="sub">Ai cũng thêm được ảnh hoặc link album. Chỉ admin xóa được, muốn gỡ ảnh thì nhắn admin.</p>'
    + (gs.length > 1 ? '<div class="presets">' + chip("", "Tất cả") + gs.map(g => chip(g, g)).join("") + "</div>" : "")
    + (show.length ? Object.keys(by).map(g => "<h3>" + esc(g || "Ảnh khác") + '</h3><div class="album">' + by[g].map(x => AV_OK.test(x.img || "")
      ? '<div><button type="button" class="news-img" data-alb-open="' + esc(x.id) + '" aria-label="Phóng to ảnh"><img src="' + x.img + '" alt="' + esc(x.t) + '" loading="lazy"></button>' + cap(x) + "</div>"
      : safeUrl(x.u) ? '<div><a class="btn" href="' + esc(safeUrl(x.u)) + '" target="_blank" rel="noopener">🖼️ Mở album</a>' + cap(x) + "</div>" : "").join("") + "</div>").join("") : '<p class="muted">Chưa có ảnh nào.</p>')
    + (DB.mode === "firebase" && ALBUM.length >= albLimit ? '<div><button type="button" id="alb-more">Xem ảnh cũ hơn</button></div>' : "");
}
function openAlbumEditor() {
  const dlg = $("#dlg"), gs = Array.from(new Set(ALBUM.map(x => x.g).filter(Boolean)));
  dlg.innerHTML = '<form method="dialog" id="f-alb"><h3>Thêm vào album</h3>'
    + '<label class="f" for="al-g">Dịp gì<input type="text" id="al-g" maxlength="60" list="al-gl" value="' + esc(albG) + '" placeholder="Ví dụ: Khai giảng, Liên hoan cuối kỳ"></label><datalist id="al-gl">' + gs.map(g => '<option value="' + esc(g) + '">').join("") + "</datalist>"
    + '<label class="f" for="al-f">Ảnh (tối đa 10 ảnh mỗi lần)<input type="file" id="al-f" accept="image/*" multiple></label>'
    + '<label class="f" for="al-u">Hoặc link album (Google Photos, Drive)<input type="url" id="al-u" placeholder="https://photos.app.goo.gl/..."></label>'
    + '<label class="f" for="al-t">Chú thích (không bắt buộc)<input type="text" id="al-t" maxlength="200"></label>'
    + '<p class="sub" style="margin:0">Ảnh được nén lại, nên giữ bản gốc trên Drive. Người ngoài rành kỹ thuật cũng có thể xem được, đừng đăng ảnh riêng tư.</p>'
    + '<div class="row"><button class="primary" type="submit" id="al-go">Thêm</button><button type="button" id="al-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#al-close").addEventListener("click", () => dlg.close());
  $("#f-alb").addEventListener("submit", async e => {
    e.preventDefault();
    const fs = Array.from($("#al-f").files || []), u = $("#al-u").value.trim(), base = { h: me(), t: $("#al-t").value.trim().slice(0, 200), g: $("#al-g").value.trim().slice(0, 60) };
    if (fs.length > 10) { toast("Chọn tối đa 10 ảnh mỗi lần."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    if (!fs.length && !u) { toast("Chọn ảnh hoặc dán link album."); return; }
    $("#al-go").disabled = true; let n = 0;
    for (const f of fs) {
      toast("Đang tải ảnh " + (n + 1) + "/" + fs.length + "…");
      let img; try { img = await shrinkPhoto(f, 300000); } catch (ex) { toast("Không đọc được ảnh " + f.name); continue; }
      if (!(await colWrite("album", uid(), Object.assign({ img, at: Date.now() }, base)))) { $("#al-go").disabled = false; return; }
      n++;
    }
    if (u && !(await colWrite("album", uid(), Object.assign({ u: safeUrl(u), at: Date.now() }, base)))) { $("#al-go").disabled = false; return; }
    dlg.close(); if (n || u) toast("Đã thêm vào album");
  });
}

/* ================= phim (sở thích của admin) ================= */
/* movies/{id}: chỉ admin ghi. Khi tính năng đang tắt (features.movies), firestore.rules chặn luôn việc đọc,
   nên người khác không xem được kể cả khi đọc thẳng dữ liệu. Bật ở tab Quản lý thì cả lớp xem được. */
const moviesOn = () => !!STATE.features.movies;
const canMovies = () => isAdmin() || moviesOn();
let movUnsub = null, mvFilter = "all", mvGroup = "", mvSort = "rel";
function syncMovies() {
  if (DB.mode !== "firebase") return;
  const want = session.realAdmin || moviesOn();
  if (!want && movUnsub) { movUnsub(); movUnsub = null; MOVIES = []; }
  if (want && !movUnsub) {
    movUnsub = DB.fs.collection("movies").onSnapshot(qs => {
      const l = []; qs.forEach(d => l.push(Object.assign({}, d.data(), { id: d.id }))); DB.denied.delete("movies"); setCol("movies", l);
    }, err => { console.error(err); movUnsub = null; MOVIES = []; if (session.realAdmin && err.code === "permission-denied") DB.denied.add("movies"); renderSoon(); });
  }
}
/* Ngày chiếu còn ở phía trước: chưa xem được, hiện đếm ngược */
const mvSoon = m => !!m.rel && m.rel > ymd(new Date());
const mvDays = m => Math.round((pd(m.rel) - dayStart(new Date())) / 864e5);
const mvRel = m => m.rel || (m.y ? m.y + "-12-31" : "9999");
const mvCmp = (a, b) => mvSort === "ord" ? (a.ord || 1e4) - (b.ord || 1e4) || mvRel(a).localeCompare(mvRel(b)) : mvRel(a).localeCompare(mvRel(b)) || a.at - b.at;
/* Thêm danh sách Marvel (js/data.js). Mã cố định theo tên nên bấm lần nữa không bị trùng; phim đã tự thêm thì chỉ điền chỗ còn thiếu */
function marvelTodo(rows, g) {
  const byT = {}; MOVIES.forEach(m => (byT[m.t.toLowerCase()] = m));
  return rows.map(([t, rel, ord, eps], i) => {
    const m = byT[t.toLowerCase()];
    if (!m) return ["mcu_" + t.toLowerCase().replace(/[^a-z0-9]+/g, "_"), Object.assign({ h: me(), t, g, y: +rel.slice(0, 4), rel, ord, u: "", rate: 0, sum: "", seen: 0, at: Date.now() + i }, eps ? { eps, ew: [] } : {})];
    const p = {}; if (!m.rel) { p.rel = rel; p.y = +rel.slice(0, 4); } if (!m.ord && ord) p.ord = ord; if (!m.g) p.g = g; if (eps && !m.eps) p.eps = eps;
    return Object.keys(p).length ? [m.id, p] : null;
  }).filter(Boolean);
}
const mcuTodo = tv => tv ? marvelTodo(MARVEL_TV, "Marvel phim bộ") : marvelTodo(MARVEL, "Marvel");
/* Phim bộ: eps = số tập, ew = các tập đã xem. Xem đủ tập thì tính là đã xem cả mùa (seen) */
const epSeen = m => m.eps ? (Array.isArray(m.ew) ? m.ew : []).filter(n => n >= 1 && n <= m.eps) : [];
const epPatch = (m, ew) => ({ ew, seen: ew.length >= m.eps ? m.seen || Date.now() : 0 });
const allEps = n => Array.from({ length: n }, (_, i) => i + 1);
async function addMarvel(tv) {
  const todo = mcuTodo(tv); if (!todo.length) return;
  if (!confirm("Thêm " + todo.length + (tv ? " mùa phim bộ" : " phim") + " Marvel Studios (MCU) vào danh sách?")) return;
  if (DB.mode !== "firebase") { for (const [id, p] of todo) await colWrite("movies", id, p); return; }
  try { const b = DB.fs.batch(); todo.forEach(([id, p]) => b.set(DB.fs.collection("movies").doc(id), p, { merge: true })); await b.commit(); writeLog([{ a: "add", t: todo.length + " phim Marvel" }]); toast("Đã thêm " + todo.length + " phim"); } catch (e) { saveErr(e); }
}
/* Áp dụng tóm tắt viết sẵn (js/marvel-tomtat.txt) cho mọi phim Marvel, thay tóm tắt cũ. sv = bản đã áp dụng, nên sửa tay sau đó thì không bị ghi đè nữa */
const sumTitles = new Set(MARVEL.concat(MARVEL_TV).filter(x => x[1] <= MARVEL_SUM_TO).map(x => x[0].toLowerCase()));
const sumTodo = () => MOVIES.filter(m => m.sv !== MARVEL_SUM_V && sumTitles.has(m.t.toLowerCase()));
async function addMarvelSums() {
  const l = sumTodo(), n = l.length; if (!n) return;
  /* Bản 1 luôn mở đầu bằng "**Không lộ nội dung:**"; khác vậy là tự viết */
  const own = l.filter(m => m.sum && !m.sum.startsWith("**Không lộ nội dung:**")).map(m => m.t);
  if (!confirm("Áp dụng tóm tắt mới cho " + n + " phim? Tóm tắt cũ sẽ mất." + (own.length ? "\n\nTrong đó có " + own.length + " phim bạn tự viết hoặc đã sửa: " + own.slice(0, 12).join(", ") + (own.length > 12 ? "…" : "") + ". Muốn giữ thì chép ra trước." : ""))) return;
  let txt; try { const r = await fetch("js/marvel-tomtat.txt"); if (!r.ok) throw new Error(r.status); txt = await r.text(); } catch (e) { console.error(e); toast("Không tải được file tóm tắt. Kiểm tra mạng rồi thử lại."); return; }
  const by = {}; txt.replace(/\r\n/g, "\n").split(/^# /m).slice(1).forEach(x => { const i = x.indexOf("\n"); by[x.slice(0, i).trim().toLowerCase()] = x.slice(i + 1).trim(); });
  const todo = sumTodo().map(m => [m.id, by[m.t.toLowerCase()]]).filter(x => x[1]);
  if (!todo.length) { toast("Không có tóm tắt nào để điền."); return; }
  if (DB.mode !== "firebase") { for (const [id, sum] of todo) await colWrite("movies", id, { sum, sv: MARVEL_SUM_V }); return; }
  try { const b = DB.fs.batch(); todo.forEach(([id, sum]) => b.set(DB.fs.collection("movies").doc(id), { sum, sv: MARVEL_SUM_V }, { merge: true })); await b.commit(); writeLog([{ a: "edit", t: "áp dụng tóm tắt có sẵn cho " + todo.length + " phim" }]); toast("Đã thay tóm tắt cho " + todo.length + " phim"); } catch (e) { saveErr(e); }
}
/* Chọn vài phim rồi tạo bình chọn ở tab Bình chọn. Cả lớp bình chọn được kể cả khi trang Phim đang ẩn */
function openMoviePoll() {
  const list = MOVIES.filter(m => !m.seen && !m.eps).sort((a, b) => mvSoon(b) - mvSoon(a) || mvCmp(a, b)), dlg = $("#dlg");
  if (list.length < 2) { toast("Cần ít nhất 2 phim chưa xem để bình chọn."); return; }
  dlg.innerHTML = '<form method="dialog" id="f-mvp"><h3>Cho lớp bình chọn phim đi xem chung</h3><div class="bl-grid">'
    + list.map(m => '<label><input type="checkbox" data-id="' + esc(m.id) + '"> ' + esc(m.t) + (mvSoon(m) ? " (chiếu " + fmt(pd(m.rel)) + ")" : "") + "</label>").join("")
    + '</div><p class="sub" style="margin:0">Cả lớp chỉ thấy tên các phim bạn chọn ở đây.</p><div class="row"><button class="primary" type="submit">Tiếp tục</button><button type="button" id="mvp-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#mvp-close").addEventListener("click", () => dlg.close());
  $("#f-mvp").addEventListener("submit", e => {
    e.preventDefault(); const ids = $$("#f-mvp input:checked").map(x => x.dataset.id);
    if (ids.length < 2) { toast("Chọn ít nhất 2 phim."); return; }
    dlg.close();
    openPollEditor("", "", { q: "Đi xem phim chung: chọn phim nào?", multi: true, cap: 0, opts: list.filter(m => ids.includes(m.id)).map(m => m.t + (mvSoon(m) ? " (chiếu " + fmt(pd(m.rel)) + ")" : "")) });
  });
}
const qaOf = m => Array.isArray(m.qa) ? m.qa.filter(x => x && x.q) : [];
/* Nhãn, số tập, nút đánh dấu: dùng chung cho thẻ phim và trang riêng của phim */
const mvTags = m => '<div class="row small muted">' + (m.g ? '<span class="tag kind">' + esc(m.g) + "</span>" : "")
  + (m.seen ? '<span class="tag offl">✓ Đã xem ' + fmt(new Date(m.seen)) + "</span>" : mvSoon(m) ? '<span class="tag chg">Chiếu ' + fmt(pd(m.rel)) + " · còn " + mvDays(m) + " ngày</span>" : '<span class="tag self">Chưa xem</span>')
  + (m.rate ? '<span aria-label="' + m.rate + ' trên 5 sao">' + STARS(m.rate) + "</span>" : "") + "</div>";
const mvEps = m => !m.eps ? "" : '<div class="small">Đã xem ' + epSeen(m).length + "/" + m.eps + ' tập</div><div class="eps">' + allEps(m.eps).map(n => { const on = epSeen(m).includes(n); return isAdmin() ? '<button type="button" data-ep="' + esc(m.id) + "|" + n + '" aria-pressed="' + on + '" aria-label="Tập ' + n + '">' + n + "</button>" : '<span class="' + (on ? "on" : "") + '">' + n + "</span>"; }).join("") + "</div>";
const mvSeenBtn = m => !isAdmin() || (mvSoon(m) && !m.seen) ? "" : '<button type="button" class="sm" data-mv-seen="' + esc(m.id) + '">' + (m.seen ? "Bỏ đã xem" : "✓ Đã xem") + "</button>";
function movieHTML(m) {
  const qa = qaOf(m).length, has = [m.sum && "📝 Có tóm tắt", qa && "💬 " + qa + " thắc mắc"].filter(Boolean).join(" · "), btn = mvSeenBtn(m);
  return '<article class="movie card' + (m.seen ? " seen" : "") + '"><div><h3><a href="#phim-' + esc(m.id) + '">' + (mvSort === "ord" && m.ord && !m.eps ? '<span class="muted">' + m.ord + ".</span> " : "") + esc(m.t) + (m.y ? ' <span class="muted">(' + m.y + ")</span>" : "") + "</a></h3>" + mvTags(m) + "</div>"
    + mvEps(m) + (has ? '<div class="small muted">' + has + "</div>" : "") + (btn ? '<div class="row small">' + btn + "</div>" : "") + "</article>";
}
/* Ảnh và diễn viên phim Marvel: js/marvel-anh.json, khớp theo tên phim, chỉ tải khi mở trang một phim.
   M[tên phim] = { p: poster, u: trang TVMaze, v: phim hoạt hình, c: [[diễn viên, vai, ảnh nhân vật, trang nhân vật trên wiki Marvel]] }; A[diễn viên] = { i: ảnh, w: trang Wikipedia, f: [[phim khác, năm]] } */
let mvPics = null, mvPicsP = null, mvCastAll = "";
const picKey = t => String(t || "").trim().toLowerCase();
const loadMvPics = () => mvPicsP || (mvPicsP = fetch("js/marvel-anh.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(d => { d.K = new Map(Object.keys(d.M).map(t => [picKey(t), d.M[t]])); mvPics = d; }).catch(e => { mvPicsP = null; console.error(e); }));
const TVM = "https://static.tvmaze.com/uploads/images/", picOf = m => (mvPics && mvPics.K.get(picKey(m.t))) || null;
const faceUrl = i => i ? i.replace(/^c:/, "https://thumb.wikimedia.org/wikipedia/commons/thumb/").replace(/^u:/, "https://upload.wikimedia.org/wikipedia/commons/thumb/").replace(/^e:/, "https://upload.wikimedia.org/wikipedia/en/").replace(/^[ta]:/, TVM) : "";
const netImg = (src, alt) => '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" referrerpolicy="no-referrer">';
/* Wikimedia hay từ chối tạm khi tải nhiều ảnh gần nhau: thử lại 3 lần, chờ lâu dần, rồi mới bỏ ảnh */
const imgRetry = (i, drop) => i.addEventListener("error", () => { const k = +(i.dataset.again || 0); if (k >= 3) return drop(); i.dataset.again = k + 1; setTimeout(() => { i.src = i.getAttribute("src"); }, [1500, 4000, 9000][k] + Math.random() * 1500); });
/* Đuôi #x hoặc #x,zoom của ảnh: căn khung theo chiều ngang (%) và phóng to, cho ảnh ngang hay ảnh ghép hai người */
const faceCrop = i => { const c = /#(\d+)(?:,([\d.]+))?$/.exec(i); return c ? ' style="object-position:' + c[1] + "% 20%" + (c[2] ? ";transform:scale(" + c[2] + ");transform-origin:" + c[1] + "% 0" : "") + '"' : ""; };
const faceBox = (n, i, lbl) => '<span class="act-i"><i aria-hidden="true">' + esc(String(n).replace(/\(.*?\)|"/g, "").split(" / ")[0].trim().split(/\s+/).filter((w, k, l) => !k || k === l.length - 1).map(w => w[0]).join("")) + "</i>" + (i ? netImg(faceUrl(i), "").replace("<img", "<img" + faceCrop(i)) : "") + (lbl ? "<small>" + lbl + "</small>" : "") + "</span>";
/* Hai ảnh cạnh nhau: người đóng ngoài đời và nhân vật trong phim (a: là bản hoạt hình của nhân vật). Chưa có ảnh nhân vật thì mở trang của nhân vật trên wiki Marvel, wiki đó không cho trang khác nhúng ảnh */
const charUrl = c => c[3] ? "https://marvelcinematicuniverse.fandom.com/wiki/" + encodeURIComponent(c[3].replace(/ /g, "_")).replace(/%2F/g, "/") : "";
function pairHTML(c, v) {
  const me = faceBox(c[0], (mvPics.A[c[0]] || {}).i, v ? "Lồng tiếng" : "Ngoài đời"), ch = faceBox(c[1], c[2], !v && /^a:/.test(c[2] || "") ? "Bản hoạt hình" : "Trong phim");
  return '<div class="act-2"><button type="button" data-act="' + esc(c[0]) + '" aria-label="Xem ' + esc(c[0]) + '">' + me + "</button>"
    + (c[2] ? '<button type="button" data-char="' + esc(faceUrl(c[2])) + '" data-cap="' + esc(c[1] + " · " + c[0]) + '" aria-label="Phóng to ảnh ' + esc(c[1]) + '">' + ch + "</button>"
      : c[3] ? '<a href="' + esc(charUrl(c)) + '" target="_blank" rel="noopener" aria-label="Xem ảnh ' + esc(c[1]) + ' trên wiki Marvel"><span class="act-i act-w">Xem ảnh ↗<small>Trong phim</small></span></a>' : ch) + "</div>";
}
function mvCastHTML(m) {
  const p = picOf(m); if (!p) return "";
  const all = mvCastAll === m.id, cast = all ? p.c : p.c.slice(0, 12);
  return "<h3>" + (p.v ? "Diễn viên lồng tiếng" : "Diễn viên") + '</h3><div class="acts">' + cast.map(c => '<div class="act">' + pairHTML(c, p.v) + '<button type="button" class="act-n" data-act="' + esc(c[0]) + '"><b>' + esc(c[0]) + '</b><span class="muted">' + (p.v ? "lồng tiếng" : "đóng vai") + "</span><strong>" + esc(c[1]) + "</strong></button></div>").join("") + "</div>"
    + (all || p.c.length <= 12 ? "" : '<div><button type="button" class="sm" data-act-all="' + esc(m.id) + '">Xem tất cả ' + p.c.length + " diễn viên</button></div>");
}
function openActor(n) {
  const p = picOf(MOVIES.find(x => x.id === route().k) || {}), now = p && p.c.find(c => c[0] === n), a = mvPics.A[n] || {}, dlg = $("#dlg"), li = (t, s) => "<li>" + t + (s ? ' <span class="muted">' + esc(s) + "</span>" : "") + "</li>";
  const roles = Object.keys(mvPics.M).map(t => [t, mvPics.M[t].c.find(c => c[0] === n)]).filter(x => x[1]);
  dlg.innerHTML = '<div class="act-d"><div class="act-h">' + '<div class="act-2">' + faceBox(n, a.i, now ? "Ngoài đời" : "") + (now && now[2] ? faceBox(now[1], now[2], !p.v && /^a:/.test(now[2]) ? "Bản hoạt hình" : "Trong phim") : "") + "</div>" + "<div><h3>" + esc(n) + "</h3>" + (now ? "<div>" + (p.v ? "Lồng tiếng " : "Đóng vai ") + "<b>" + esc(now[1]) + "</b></div>" : "") + '<div class="small muted">' + roles.length + " phim Marvel trong danh sách</div>"
    + (a.w ? '<a class="small" href="https://en.wikipedia.org/wiki/' + esc(encodeURIComponent(a.w.replace(/ /g, "_"))) + '" target="_blank" rel="noopener">Diễn viên trên Wikipedia</a>' : "")
    + (now && now[3] ? '<br><a class="small" href="' + esc(charUrl(now)) + '" target="_blank" rel="noopener">Nhân vật trên wiki Marvel</a>' : "") + "</div></div>"
    + (a.f ? "<h4>Phim khác có người này</h4><ul>" + a.f.map(f => li(esc(f[0]), f[1] ? "(" + f[1] + ")" : "")).join("") + "</ul>" : "")
    + "<h4>Vai trong Marvel</h4><ul>" + roles.map(([t, c]) => { const m = MOVIES.find(x => picKey(x.t) === picKey(t)); return li(m ? '<a href="#phim-' + esc(m.id) + '">' + esc(t) + "</a>" : esc(t), c[1] + (mvPics.M[t].v && !/lồng tiếng/.test(c[1]) ? " (lồng tiếng)" : "")); }).join("") + "</ul>"
    + '<div class="row"><button type="button" class="primary" id="act-x">Đóng</button></div></div>';
  $$("img", dlg).forEach(i => imgRetry(i, () => i.remove()));
  $$('a[href^="#"]', dlg).forEach(l => l.addEventListener("click", () => dlg.close()));
  $("#act-x").addEventListener("click", () => dlg.close());
  dlg.showModal(); dlg.scrollTop = 0;
}
/* Trang riêng của một phim (#phim-<mã>). Tóm tắt và giải đáp viết bằng Markdown, bindMain đổ vào các ô data-mv-md */
function moviePageHTML(id) {
  const back = '<p><a href="#phim">← Phim</a></p>', m = MOVIES.find(x => x.id === id);
  if (!m) return back + '<p class="muted">' + (DB.mode === "firebase" && !DB.moviesLoaded ? "Đang tải…" : "Không tìm thấy phim này, có thể đã bị xóa.") + "</p>";
  const qa = qaOf(m), ad = isAdmin(), mid = esc(m.id), info = [m.rel ? "Ngày chiếu: " + fmt(pd(m.rel)) : m.y ? "Năm: " + m.y : "", m.ord ? "Thứ tự trong dòng thời gian: " + m.ord : ""].filter(Boolean).join(" · ");
  const pic = picOf(m);
  return back + '<article class="card blog"><div class="mv-top">' + (pic && pic.p ? '<button type="button" class="poster" data-pic="' + esc(pic.p) + '" aria-label="Xem poster">' + netImg(pic.p.replace("original_untouched", "medium_portrait"), "") + "</button>" : "") + '<div class="mv-i"><h2>' + esc(m.t) + (m.y ? ' <span class="muted">(' + m.y + ")</span>" : "") + "</h2>" + mvTags(m) + (info ? '<div class="small muted">' + info + "</div>" : "") + mvEps(m)
    + '<div class="row small">' + (safeUrl(m.u) ? '<a class="btn sm" href="' + esc(safeUrl(m.u)) + '" target="_blank" rel="noopener">▶ Mở link phim</a>' : "") + mvSeenBtn(m)
      + (ad ? '<button type="button" class="link-btn" data-mv-edit="' + mid + '">Sửa</button><button type="button" class="link-btn danger" data-mv-del="' + mid + '">Xóa</button>' : "") + "</div></div></div>" + mvCastHTML(m)
    + "<h3>Tóm tắt</h3>" + (m.sum ? '<div class="md" data-mv-md="sum">Đang tải…</div>' : '<p class="muted" style="margin:0">Chưa có tóm tắt.' + (ad ? " Bấm Sửa để viết." : "") + "</p>")
    + '<div class="spread"><h3>Thắc mắc & giải đáp</h3>' + (ad ? '<button type="button" class="sm" data-qa="' + mid + '|-1">+ Thắc mắc</button>' : "") + "</div>"
    + (qa.length ? qa.map((x, i) => '<div class="qa"><b>' + esc(x.q) + "</b>" + (x.a ? '<div class="md" data-mv-md="' + i + '">Đang tải…</div>' : '<p class="muted">Chưa có giải đáp.</p>')
      + (ad ? '<button type="button" class="link-btn small" data-qa="' + mid + "|" + i + '">' + (x.a ? "Sửa" : "Thêm giải đáp") + "</button>" : "") + "</div>").join("") : '<p class="muted" style="margin:0">Chưa có thắc mắc nào.</p>')
    + (pic ? '<div class="small muted">Nguồn ảnh: Wikipedia, Wikimedia Commons' + (pic.u ? ', <a href="' + esc(pic.u) + '" target="_blank" rel="noopener">TVMaze</a> (CC BY-SA)' : ", TVMaze") + ".</div>" : "") + "</article>";
}
function moviesHTML() {
  const ad = isAdmin(), one = MOVIES.filter(m => !m.eps), tvs = MOVIES.filter(m => m.eps && !mvSoon(m)), seen = one.filter(m => m.seen).length, total = one.filter(m => m.seen || !mvSoon(m)).length;
  const soon = MOVIES.filter(m => mvSoon(m) && !m.seen).sort((a, b) => a.rel.localeCompare(b.rel)), todo = ad ? mcuTodo(false).length : 0, todoTv = ad ? mcuTodo(true).length : 0, todoSum = ad ? sumTodo().length : 0;
  const fit = m => mvFilter === "all" || (mvFilter === "seen" ? !!m.seen : !m.seen && mvSoon(m) === (mvFilter === "soon"));
  const groups = Array.from(new Set(MOVIES.map(m => m.g).filter(Boolean))).sort((a, b) => a.localeCompare(b, "vi"));
  if (mvGroup && !groups.includes(mvGroup)) mvGroup = "";
  const list = MOVIES.filter(m => fit(m) && (!mvGroup || m.g === mvGroup)).sort(mvCmp);
  const chip = (attr, v, cur, n) => '<button type="button" class="preset" data-' + attr + '="' + esc(v) + '" aria-pressed="' + (v === cur) + '">' + esc(n) + "</button>";
  return '<div class="spread"><h2>Phim</h2><div class="row">' + (todo ? '<button type="button" data-mv-mcu="">+ Danh sách Marvel (' + todo + ")</button>" : "") + (todoTv ? '<button type="button" data-mv-mcu="tv">+ Phim bộ Marvel (' + todoTv + ")</button>" : "") + (todoSum ? '<button type="button" data-mv-sums>📝 Áp dụng tóm tắt Marvel (' + todoSum + ")</button>" : "") + '<button type="button" data-mv-poll>🗳️ Cho lớp bình chọn</button>' + (ad ? '<button type="button" class="primary" data-mv-new>+ Thêm phim</button>' : "") + "</div></div>"
    + (ad ? '<div class="strip"><span>' + (moviesOn() ? "Cả lớp đang xem được trang này." : "🔒 Chỉ mình bạn thấy trang này.") + '</span> <a href="#quan-ly">Đổi ở tab Quản lý</a></div>' : "")
    + (soon.length ? '<div class="stats">' + soon.slice(0, 3).map(m => "<div><b>" + mvDays(m) + " ngày</b><span>" + esc(m.t) + " · " + fmt(pd(m.rel)) + "</span></div>").join("") + "</div>" : "")
    + (MOVIES.length ? '<div class="small">Đã xem <b>' + seen + "/" + total + "</b> phim" + (tvs.length ? " · <b>" + tvs.reduce((n, m) => n + epSeen(m).length, 0) + "/" + tvs.reduce((n, m) => n + m.eps, 0) + "</b> tập phim bộ" : "") + '</div><div class="bill-prog" aria-hidden="true"><span style="width:' + Math.round(100 * seen / Math.max(1, total)) + '%"></span></div>'
      + '<div class="presets">' + chip("mv-f", "all", mvFilter, "Tất cả") + chip("mv-f", "todo", mvFilter, "Chưa xem") + chip("mv-f", "seen", mvFilter, "Đã xem") + chip("mv-f", "soon", mvFilter, "Sắp chiếu") + "</div>"
      + '<div class="presets">' + chip("mv-s", "rel", mvSort, "Thứ tự ra mắt") + chip("mv-s", "ord", mvSort, "Dòng thời gian") + "</div>"
      + (groups.length ? '<div class="presets">' + chip("mv-g", "", mvGroup, "Mọi loạt phim") + groups.map(g => chip("mv-g", g, mvGroup, g)).join("") + "</div>" : "")
      + (list.length ? '<div class="posts">' + list.map(movieHTML).join("") + "</div>" : '<p class="muted">Không có phim nào khớp bộ lọc.</p>')
      : '<p class="muted">Chưa có phim nào.</p>');
}
function openMovieEditor(id) {
  const m = (id && MOVIES.find(x => x.id === id)) || {}, dlg = $("#dlg");
  const groups = Array.from(new Set(["Marvel"].concat(MOVIES.map(x => x.g).filter(Boolean))));
  dlg.innerHTML = '<form method="dialog" id="f-mv"><h3>' + (id ? "Sửa phim" : "Thêm phim") + "</h3>"
    + '<label class="f" for="mv-t">Tên phim<input type="text" id="mv-t" maxlength="120" value="' + esc(m.t || "") + '" placeholder="Ví dụ: Avengers: Endgame" required></label>'
    + '<label class="f" for="mv-u">Link phim (không bắt buộc)<input type="url" id="mv-u" value="' + esc(m.u || "") + '" placeholder="https://..."></label>'
    + '<div class="grid-form"><label class="f" for="mv-g">Loạt phim<input type="text" id="mv-g" maxlength="40" list="mv-gl" value="' + esc(m.g || "") + '" placeholder="Marvel"></label><datalist id="mv-gl">' + groups.map(g => '<option value="' + esc(g) + '">').join("") + "</datalist>"
    + '<label class="f" for="mv-rel">Ngày chiếu<input type="date" id="mv-rel" value="' + esc(m.rel || "") + '"></label>'
    + '<label class="f" for="mv-y">Năm (nếu không nhớ ngày)<input type="number" id="mv-y" min="1900" max="2100" value="' + (m.y || "") + '"></label>'
    + '<label class="f" for="mv-o">Thứ tự trong dòng thời gian<input type="number" id="mv-o" min="0" max="999" step="any" value="' + (m.ord || "") + '"></label>'
    + '<label class="f" for="mv-e">Số tập (phim bộ)<input type="number" id="mv-e" min="0" max="60" value="' + (m.eps || "") + '"></label>'
    + '<label class="f" for="mv-r">Chấm điểm<select id="mv-r">' + [0, 1, 2, 3, 4, 5].map(n => '<option value="' + n + '"' + (n === (m.rate || 0) ? " selected" : "") + ">" + (n ? STARS(n) : "Chưa chấm") + "</option>").join("") + "</select></label></div>"
    + '<label class="f" for="mv-s">Tóm tắt (viết được Markdown; dán link ảnh là hiện ảnh)</label>' + mdBarHTML([0, 1, 2, 3, 6, 7], "") + '<textarea id="mv-s" class="md-in" rows="10" maxlength="50000">' + esc(m.sum || "") + '</textarea><div class="md card" id="be-v" hidden></div>'
    + '<label class="row" for="mv-seen"><input type="checkbox" id="mv-seen"' + (m.seen ? " checked" : "") + "> Đã xem</label>"
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="mv-close">Hủy</button></div></form>';
  dlg.classList.add("wide"); dlg.addEventListener("close", () => dlg.classList.remove("wide"), { once: true });
  dlg.showModal(); mdTools($("#mv-s"));
  $("#mv-close").addEventListener("click", () => dlg.close());
  $("#f-mv").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#mv-t").value.trim().slice(0, 120), u = $("#mv-u").value.trim();
    if (!t) { toast("Nhập tên phim."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    const item = { h: m.h || me(), t, u: safeUrl(u), g: $("#mv-g").value.trim().slice(0, 40), rel: $("#mv-rel").value, y: +$("#mv-rel").value.slice(0, 4) || +$("#mv-y").value || 0, ord: +$("#mv-o").value || 0, rate: +$("#mv-r").value,
      sum: $("#mv-s").value.trim().slice(0, 50000), seen: $("#mv-seen").checked ? (m.seen || Date.now()) : 0, at: m.at || Date.now() };
    const eps = Math.min(60, Math.max(0, Math.round(+$("#mv-e").value || 0)));
    /* Đổi ô "Đã xem" thì đánh dấu hoặc bỏ cả mùa; không đổi thì giữ các tập đã tích */
    if (eps) { item.eps = eps; Object.assign(item, epPatch({ eps, seen: m.seen }, item.seen && !m.seen ? allEps(eps) : !item.seen && m.seen ? [] : epSeen(Object.assign({}, m, { eps })))); } else if (m.eps) { item.eps = 0; item.ew = []; }
    dlg.close();
    colWrite("movies", id || uid(), item, id ? "Đã sửa" : "Đã thêm phim");
  });
}
/* Một câu thắc mắc và giải đáp. i = -1 là thêm mới */
function openQaEditor(id, i) {
  const m = MOVIES.find(x => x.id === id); if (!m) return;
  const qa = qaOf(m), x = qa[i] || {}, dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-qa"><div><div class="eyebrow">' + esc(m.t) + "</div><h3>Thắc mắc & giải đáp</h3></div>"
    + '<label class="f" for="qa-q">Thắc mắc<textarea id="qa-q" rows="2" maxlength="500" required>' + esc(x.q || "") + "</textarea></label>"
    + '<label class="f" for="qa-a">Giải đáp (để trống nếu chưa biết; viết được Markdown, link ảnh)<textarea id="qa-a" rows="4" maxlength="3000">' + esc(x.a || "") + "</textarea></label>"
    + '<div class="row"><button class="primary" type="submit">Lưu</button>' + (qa[i] ? '<button type="button" class="danger" id="qa-del">Xóa</button>' : "") + '<button type="button" id="qa-close">Hủy</button></div></form>';
  dlg.showModal();
  const save = (list, msg) => { dlg.close(); colWrite("movies", id, { qa: list }, msg); };
  $("#qa-close").addEventListener("click", () => dlg.close());
  const del = $("#qa-del"); if (del) del.addEventListener("click", () => { if (confirm("Xóa thắc mắc này?")) save(qa.filter((_, j) => j !== i), "Đã xóa"); });
  $("#f-qa").addEventListener("submit", e => {
    e.preventDefault();
    const q = $("#qa-q").value.trim().slice(0, 500), a = $("#qa-a").value.trim().slice(0, 3000);
    if (!q) { toast("Nhập thắc mắc."); return; }
    save(qa[i] ? qa.map((y, j) => j === i ? { q, a } : y) : qa.concat([{ q, a }]), "Đã lưu");
  });
}

/* ================= hỏi đáp theo môn ================= */
/* Câu hỏi (qs) và câu trả lời (ans, q = mã câu hỏi) nằm trong hồ sơ người viết. best = câu trả lời được ghim, lưu ở câu hỏi. */
const profItems = (f, ok) => { const out = []; activeProfiles().forEach(([h, p]) => { for (const id in (p[f] || {})) { const x = p[f][id]; if (x && !x.del && x.t && ok(x)) out.push(Object.assign({}, x, { id, h, at: x.at || 0 })); } }); return out; };
const allQs = () => profItems("qs", x => C[x.c]).sort((a, b) => b.at - a.at);
const allAns = () => profItems("ans", x => x.q);
let hdC = "";
function qCard(x, ans) {
  const as = ans.filter(a => a.q === x.id).sort((a, b) => (b.id === x.best) - (a.id === x.best) || a.at - b.at), own = canManage(x.h);
  return '<article class="card qcard" id="hoi-' + esc(x.id) + '"><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 28) + "<div><b>" + esc(dispName(x.h)) + '</b><div class="small muted"><a href="#mon-' + x.c + '">' + esc(C[x.c].n) + "</a> · " + relTime(x.at) + "</div></div></div>"
    + '<p class="post-t"><b>' + linkify(x.t) + "</b></p>"
    + as.map(a => '<div class="ans' + (a.id === x.best ? " best" : "") + '">' + (a.id === x.best ? '<div class="pin-tag">📌 Câu trả lời hay</div>' : "") + '<p class="post-t">' + linkify(a.t) + '</p><div class="row small muted"><span>' + esc(dispName(a.h)) + " · " + relTime(a.at) + "</span>"
      + (own ? '<button type="button" class="link-btn" data-hd-best="' + esc(x.h + "|" + x.id + "|" + a.id) + '">' + (a.id === x.best ? "Bỏ ghim" : "📌 Ghim") + "</button>" : "")
      + (canManage(a.h) ? '<button type="button" class="link-btn" data-hd-ans="' + esc(x.id + "|" + a.h + "|" + a.id) + '">Sửa</button><button type="button" class="link-btn danger" data-hd-del="' + esc("ans|" + a.h + "|" + a.id) + '">Xóa</button>' : "") + "</div></div>").join("")
    + '<div class="row small"><button type="button" class="sm" data-hd-ans="' + esc(x.id) + '||">Trả lời</button>' + (as.length ? "" : '<span class="tag chg">Chưa có trả lời</span>')
    + (own ? '<button type="button" class="link-btn" data-hd-ask="' + esc(x.c + "|" + x.h + "|" + x.id) + '">Sửa</button><button type="button" class="link-btn danger" data-hd-del="' + esc("qs|" + x.h + "|" + x.id) + '">Xóa</button>' : "") + "</div></article>";
}
function askHTML() {
  const qs = allQs(), an = allAns(), has = new Set(an.map(a => a.q)), cs = Array.from(new Set(qs.map(x => x.c)));
  const list = qs.filter(x => !hdC || (hdC === "?" ? !has.has(x.id) : x.c === hdC)), chip = (v, n) => '<button type="button" class="preset" data-hd-c="' + v + '" aria-pressed="' + (v === hdC) + '">' + esc(n) + "</button>";
  return '<div class="spread"><h2>Hỏi đáp theo môn</h2><button type="button" class="primary" data-hd-ask="||">+ Đặt câu hỏi</button></div><p class="sub">Câu hỏi và trả lời nằm lại theo môn để ôn thi. Người hỏi hoặc admin ghim câu trả lời hay lên đầu.</p>'
    + (qs.length ? '<div class="presets">' + chip("", "Tất cả") + chip("?", "Chưa trả lời") + cs.map(c => chip(c, C[c].n)).join("") + "</div>" : "")
    + (list.length ? '<div class="feed">' + list.map(x => qCard(x, an)).join("") + "</div>" : '<p class="muted">Chưa có câu hỏi nào.</p>');
}
/* Hộp nhập dùng chung cho các mục ngắn lưu trong hồ sơ. body: phần ô nhập, save() trả về false nếu nhập chưa đúng */
function simpleDialog(title, body, go, save, extra) {
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-sd"><h3>' + esc(title) + "</h3>" + body + '<div class="row"><button class="primary" type="submit">' + go + "</button>" + (extra || "") + '<button type="button" id="sd-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#sd-close").addEventListener("click", () => dlg.close());
  $("#f-sd").addEventListener("submit", e => { e.preventDefault(); if (save() !== false) dlg.close(); });
}
const area = (id, label, v, max, rows, ph) => '<label class="f" for="' + id + '">' + label + '<textarea id="' + id + '" rows="' + rows + '" maxlength="' + max + '" placeholder="' + esc(ph || "") + '" required>' + esc(v || "") + "</textarea></label>";
const val = (s, n) => $(s).value.trim().slice(0, n);
function openAsk(c, own, id) {
  const x = (id && (P(own).qs || {})[id]) || {};
  simpleDialog(id ? "Sửa câu hỏi" : "Đặt câu hỏi", '<label class="f" for="hq-c">Môn<select id="hq-c">' + courseOptions(x.c || c || semCourses(semOf(ymd(new Date())))[0], false) + "</select></label>" + area("hq-t", "Câu hỏi", x.t, 2000, 5, "Ví dụ: Vì sao phải chọn phần tử trụ khi khử Gauss?"), id ? "Lưu" : "Đăng", () => {
    const t = val("#hq-t", 2000); if (!t) { toast("Nhập câu hỏi."); return false; }
    pwrite(id ? own : me(), { qs: { [id || uid()]: { c: $("#hq-c").value, t, at: x.at || Date.now() } } }, id ? "Đã sửa" : "Đã đăng. Cả lớp thấy ở chuông thông báo.");
  });
}
function openAnswer(q, own, id) {
  const x = (id && (P(own).ans || {})[id]) || {}, Q = allQs().find(y => y.id === q); if (!Q) return;
  simpleDialog("Trả lời", '<p class="post-t small muted" style="margin:0">' + esc(shortT(Q.t, 300)) + "</p>" + area("ha-t", "Câu trả lời", x.t, 4000, 6), id ? "Lưu" : "Gửi", () => {
    const t = val("#ha-t", 4000); if (!t) { toast("Nhập câu trả lời."); return false; }
    pwrite(id ? own : me(), { ans: { [id || uid()]: { q, t, at: x.at || Date.now() } } }, id ? "Đã sửa" : "Đã trả lời. Cảm ơn bạn!");
  });
}

/* ================= tóm tắt buổi học ================= */
/* Hồ sơ người viết: sums[mã buổi] = { t, at }. Mỗi người một bản cho mỗi buổi, thường chỉ cần một bạn viết. */
const sumsOf = key => activeProfiles().filter(([, p]) => p.sums && p.sums[key] && p.sums[key].t).map(([h, p]) => ({ h, t: p.sums[key].t, at: p.sums[key].at || 0 })).sort((a, b) => a.at - b.at);
function sumLineHTML(s) {
  if (!isClass(s) || s.at > new Date()) return "";
  const l = sumsOf(s.key);
  return '<button type="button" class="link-btn notes-btn" data-sum="' + s.key + '">📝 ' + (l.length ? "Xem tóm tắt buổi học (" + l.map(x => esc(dispName(x.h))).join(", ") + ")" : "Viết tóm tắt buổi học") + "</button>";
}
function openSum(key) {
  const s = sessionByKey(key); if (!s || !s.c) return;
  const l = sumsOf(key), mine = l.find(x => x.h === me()), dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-sum"><div class="dlg-h"><div><div class="eyebrow">' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part + "</div><h3>Tóm tắt: " + esc(C[s.c].n) + '</h3></div><button type="button" class="x big" id="sm-x" aria-label="Đóng">' + ICON.x + "</button></div>"
    + l.filter(x => x !== mine).map(x => '<div class="ans"><p class="post-t">' + linkify(x.t) + '</p><div class="row small muted"><span>' + esc(dispName(x.h)) + "</span>" + (isAdmin() ? '<button type="button" class="link-btn danger" data-sm-del="' + x.h + '">Xóa</button>' : "") + "</div></div>").join("")
    + '<label class="f" for="sm-t">' + (mine ? "Tóm tắt của bạn" : l.length ? "Bổ sung thêm ý của bạn" : "3–5 ý chính, mỗi ý một dòng") + '<textarea id="sm-t" rows="6" maxlength="3000" placeholder="- Khử Gauss và chọn phần tử trụ&#10;- Bài tập về nhà: 2.1 đến 2.5&#10;- Cô dặn: mang máy tính buổi sau">' + esc(mine ? mine.t : "") + "</textarea></label>"
    + '<div class="row"><button class="primary" type="submit">Lưu</button>' + (mine ? '<button type="button" class="danger" id="sm-rm">Xóa bài của mình</button>' : "") + "</div></form>";
  dlg.showModal();
  $("#sm-x").addEventListener("click", () => dlg.close());
  const rm = h => { if (confirm("Xóa tóm tắt này?")) { dlg.close(); pwrite(h, { sums: { [key]: DEL } }, "Đã xóa"); } };
  if (mine) $("#sm-rm").addEventListener("click", () => rm(me()));
  $$("[data-sm-del]", dlg).forEach(b => b.addEventListener("click", () => rm(b.dataset.smDel)));
  $("#f-sum").addEventListener("submit", e => {
    e.preventDefault(); const t = val("#sm-t", 3000); if (!t) { toast("Nhập vài ý chính."); return; }
    dlg.close(); pmine({ sums: { [key]: { t, at: mine ? mine.at : Date.now() } } }, "Đã lưu. Cảm ơn bạn!");
  });
}

/* ================= ghép nhóm tiểu luận, mượn đồ ================= */
/* Ai quan tâm thì bấm nút, dùng chung joins với "Rủ nhau" (mã mục → thời điểm bấm) */
const GK = { co: "Nhóm còn chỗ", tim: "Đang tìm nhóm" };
const allGrp = () => profItems("grp", x => GK[x.k]).sort((a, b) => !!a.closed - !!b.closed || b.at - a.at);
const zaloBtn = h => zaloOf(h) && h !== me() ? '<a class="btn sm zalo" href="' + zaloUrl(zaloOf(h)) + '" target="_blank" rel="noopener">Nhắn Zalo</a>' : "";
const ownBtns = (k, x) => canManage(x.h) ? '<button type="button" class="link-btn" data-' + k + '-edit="' + esc(x.h + "|" + x.id) + '">Sửa</button><button type="button" class="link-btn danger" data-' + k + '-del="' + esc(x.h + "|" + x.id) + '">Xóa</button>' : "";
function joinBtn(x, label) { const js = joinersOf(x.id), on = js.includes(me()); return (x.h !== me() ? '<button type="button" class="sm' + (on ? "" : " primary") + '" data-join="' + esc(x.id) + '">' + (on ? "✓ Đã báo · Hủy" : label) + "</button>" : "") + (js.length ? '<div class="small">Quan tâm: ' + peopleHTML(js) + "</div>" : ""); }
function grpHTML() {
  const l = allGrp();
  return '<div class="spread"><h2>Ghép nhóm tiểu luận</h2><button type="button" class="primary" data-grp2-new>+ Đăng tin</button></div><p class="sub">Nhóm nào còn chỗ, ai đang tìm nhóm, mạnh phần nào. Ghép xong thì đánh dấu đã đủ.</p>'
    + (l.length ? '<div class="posts">' + l.map(x => '<div class="post card' + (x.closed ? " poll closed" : "") + '"><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 32) + "<div><b>" + esc(dispName(x.h)) + '</b> <span class="tag ' + (x.k === "co" ? "offl" : "chg") + '">' + GK[x.k] + (x.k === "co" && x.n ? " · " + x.n : "") + "</span>" + (x.closed ? ' <span class="tag self">Đã đủ</span>' : "")
      + '<div class="small muted">' + (C[x.c] ? esc(C[x.c].n) + " · " : "") + relTime(x.at) + "</div></div></div>" + '<p class="post-t">' + linkify(x.t) + "</p>" + (x.sk ? '<div class="small">💪 ' + esc(x.sk) + "</div>" : "")
      + '<div class="acts">' + (x.closed ? "" : joinBtn(x, x.k === "co" ? "Mình muốn vào" : "Vào nhóm mình nhé")) + zaloBtn(x.h) + (canManage(x.h) ? '<button type="button" class="link-btn" data-grp2-close="' + esc(x.h + "|" + x.id) + '">' + (x.closed ? "Mở lại" : "Đã đủ") + "</button>" : "") + ownBtns("grp2", x) + "</div></div>").join("") + "</div>" : '<p class="muted">Chưa có tin nào.</p>');
}
function openGrp(own, id) {
  const x = (id && (P(own).grp || {})[id]) || { k: "co", n: 1 };
  simpleDialog(id ? "Sửa tin ghép nhóm" : "Ghép nhóm tiểu luận", '<div class="grid-form"><label class="f" for="g2-k">Bạn đang<select id="g2-k">' + Object.keys(GK).map(k => '<option value="' + k + '"' + (k === x.k ? " selected" : "") + ">" + GK[k] + "</option>").join("") + '</select></label><label class="f" for="g2-n">Còn mấy chỗ (nếu đã có nhóm)<input type="number" id="g2-n" min="0" max="20" value="' + (x.n || 0) + '"></label></div>'
    + '<label class="f" for="g2-c">Môn<select id="g2-c">' + courseOptions(x.c || semCourses(semOf(ymd(new Date())))[0], false) + "</select></label>" + area("g2-t", "Đề tài, mong muốn", x.t, 1000, 3, "Ví dụ: Nhóm làm về phân rã SVD, cần thêm 1 bạn viết phần ứng dụng")
    + '<label class="f" for="g2-s">Mạnh phần nào (không bắt buộc)<input type="text" id="g2-s" maxlength="200" value="' + esc(x.sk || "") + '" placeholder="Ví dụ: Python, viết báo cáo, thuyết trình"></label>', id ? "Lưu" : "Đăng", () => {
    const t = val("#g2-t", 1000); if (!t) { toast("Nhập nội dung."); return false; }
    const k = $("#g2-k").value; pwrite(id ? own : me(), { grp: { [id || uid()]: { k, n: k === "co" ? Math.max(0, +$("#g2-n").value || 0) : 0, c: $("#g2-c").value, t, sk: val("#g2-s", 200), at: x.at || Date.now() } } }, id ? "Đã sửa" : "Đã đăng. Cả lớp thấy ở chuông thông báo.");
  });
}
/* lend: k "co" = có đồ cho mượn, "can" = cần mượn; to, since, due = đang cho ai mượn, từ lúc nào, hẹn trả ngày nào */
const lendOut = x => x.k === "co" && x.to && memberName(x.to);
const allLend = () => profItems("lend", x => x.k === "co" || x.k === "can").sort((a, b) => !!lendOut(b) - !!lendOut(a) || (a.due || "9").localeCompare(b.due || "9") || b.at - a.at);
const lendLate = x => lendOut(x) && x.due && x.due < ymd(new Date());
function lendHTML() {
  const l = allLend(), sec = (n, f) => { const a = l.filter(f); return a.length ? "<h3>" + n + '</h3><div class="posts">' + a.map(x => '<div class="post card"><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 32) + "<div><b>" + esc(x.t) + '</b><div class="small muted">' + (x.k === "co" ? "Của " : "") + esc(dispName(x.h)) + (x.k === "can" ? " cần mượn" : "") + "</div></div></div>"
    + (x.note ? '<p class="post-t small">' + linkify(x.note) + "</p>" : "")
    + (lendOut(x) ? "<div><b>" + esc(dispName(x.to)) + "</b> đang giữ từ " + fmt(new Date(x.since)) + (x.due ? " · hẹn trả " + fmt(pd(x.due)) : "") + (lendLate(x) ? ' <span class="tag cancel">Quá hẹn</span>' : "") + "</div>" : "")
    + '<div class="acts">' + (lendOut(x) ? "" : joinBtn(x, x.k === "co" ? "Mình muốn mượn" : "Mình có, cho mượn")) + zaloBtn(x.h)
    + (x.k === "co" && canManage(x.h) ? (lendOut(x) ? '<button type="button" class="sm" data-lend-back="' + esc(x.h + "|" + x.id) + '">✓ Đã trả lại</button>' : '<button type="button" class="sm" data-lend-to="' + esc(x.h + "|" + x.id) + '">Đưa cho ai đó</button>') : "") + ownBtns("lend", x) + "</div></div>").join("") + "</div>" : ""; };
  return '<div class="spread"><h2>Mượn đồ, mượn sách</h2><button type="button" class="primary" data-lend-new>+ Thêm</button></div><p class="sub">Ai có gì cho mượn, ai đang giữ gì, hẹn trả khi nào. Gần tới hẹn thì trang nhắc ở tab "2 tuần tới".</p>'
    + (l.length ? sec("Đang cho mượn", lendOut) + sec("Có thể mượn", x => x.k === "co" && !lendOut(x)) + sec("Đang cần mượn", x => x.k === "can") : '<p class="muted">Chưa có gì.</p>');
}
function openLend(own, id) {
  const x = (id && (P(own).lend || {})[id]) || { k: "co" };
  simpleDialog(id ? "Sửa" : "Mượn đồ, mượn sách", '<label class="f" for="ln-k">Loại<select id="ln-k"><option value="co"' + (x.k === "co" ? " selected" : "") + '>Mình có, cho mượn</option><option value="can"' + (x.k === "can" ? " selected" : "") + '>Mình cần mượn</option></select></label><label class="f" for="ln-t">Món gì<input type="text" id="ln-t" maxlength="120" value="' + esc(x.t || "") + '" placeholder="Ví dụ: Sách Giải tích số, sạc laptop" required></label><label class="f" for="ln-n">Ghi chú (không bắt buộc)<input type="text" id="ln-n" maxlength="300" value="' + esc(x.note || "") + '"></label>', "Lưu", () => {
    const t = val("#ln-t", 120); if (!t) { toast("Nhập tên món đồ."); return false; }
    pwrite(id ? own : me(), { lend: { [id || uid()]: { k: $("#ln-k").value, t, note: val("#ln-n", 300), at: x.at || Date.now() } } }, "Đã lưu");
  });
}
function openLendTo(own, id) {
  const js = joinersOf(id), ms = allMembers().filter(m => m.h !== own).sort((a, b) => js.includes(b.h) - js.includes(a.h));
  simpleDialog("Đưa cho ai mượn?", '<div class="grid-form"><label class="f" for="lt-h">Người mượn<select id="lt-h">' + ms.map(m => '<option value="' + m.h + '">' + esc(m.n) + (js.includes(m.h) ? " (đã hỏi mượn)" : "") + '</option>').join("") + '</select></label><label class="f" for="lt-d">Hẹn trả<input type="date" id="lt-d" value="' + ymd(addD(new Date(), 14)) + '"></label></div>', "Lưu", () => {
    pwrite(own, { lend: { [id]: { to: $("#lt-h").value, since: Date.now(), due: $("#lt-d").value || DEL } } }, "Đã ghi");
  });
}
/* Nhắc ở trang đầu: mình đang giữ đồ sắp tới hẹn trả, hoặc đồ của mình bị giữ quá hẹn */
function lendStripHTML() {
  const soon = ymd(addD(new Date(), 3));
  return allLend().filter(x => lendOut(x) && x.due && ((x.to === me() && x.due <= soon) || (x.h === me() && lendLate(x)))).map(x => '<div class="strip"><span>📚 ' + (x.to === me() ? "Nhớ trả " + esc(x.t) + " cho " + esc(dispName(x.h)) : esc(dispName(x.to)) + " chưa trả " + esc(x.t)) + " (hẹn " + fmtShort(pd(x.due)) + ')</span> <a href="#muon-do">Xem</a></div>').join("");
}

/* ================= vòng quay may mắn ================= */
const WH = { off: new Set(), extra: "", rot: 0, res: "", busy: false };
const whList = () => allMembers().filter(m => !WH.off.has(m.h)).map(m => m.n).concat(WH.extra.split("\n").map(x => x.trim()).filter(Boolean)).slice(0, 60);
function wheelSVG(l) {
  const n = l.length, pt = (d, r) => { const a = (d - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); }, w = 360 / n;
  return '<svg viewBox="-104 -112 208 216" class="wheel" role="img" aria-label="Vòng quay ' + n + ' phần"><g id="wh-g" style="transform:rotate(' + WH.rot + 'deg)">'
    + l.map((t, i) => '<path d="M0 0L' + pt(i * w, 100) + "A100 100 0 " + (w > 180 ? 1 : 0) + " 1 " + pt((i + 1) * w, 100) + 'Z" style="fill:hsl(' + Math.round(i * 137.5 % 360) + ' 60% 42%)"/><text transform="rotate(' + ((i + .5) * w - 90).toFixed(2) + ')" x="94" text-anchor="end" dominant-baseline="central" font-size="' + Math.min(11, Math.max(4, 300 / n)).toFixed(1) + '">' + esc(shortT(t, 14)) + "</text>").join("")
    + '</g><circle r="9"/><path class="wh-p" d="M-8 -111H8L0 -94Z"/></svg>';
}
function wheelHTML() {
  const l = whList();
  return '<h2>Vòng quay may mắn</h2><p class="sub">Chọn người lên bảng, người mua nước. Mỗi người có cơ hội như nhau.</p><div class="wh-wrap"><div class="wh-box">' + (l.length > 1 ? wheelSVG(l) : '<p class="muted">Cần ít nhất 2 lựa chọn.</p>')
    + '<div class="wh-res" role="status">' + (WH.res ? "🎉 " + esc(WH.res) : "") + '</div><div class="row"><button type="button" class="primary" id="wh-go"' + (l.length > 1 && !WH.busy ? "" : " disabled") + ">Quay</button>"
    + (WH.res ? '<button type="button" id="wh-drop">Bỏ người này ra</button><button type="button" id="wh-chat">Gửi vào chat</button>' : "") + "</div></div>"
    + '<div class="card panel"><div class="row small"><b>Ai tham gia</b><button type="button" class="link-btn" id="wh-all">Chọn tất cả</button><button type="button" class="link-btn" id="wh-none">Bỏ hết</button></div><div class="bl-grid">' + allMembers().map(m => '<label><input type="checkbox" data-wh="' + m.h + '"' + (WH.off.has(m.h) ? "" : " checked") + "> " + esc(m.n) + "</label>").join("") + "</div>"
    + '<label class="f" for="wh-x">Lựa chọn khác, mỗi dòng một cái<textarea id="wh-x" rows="3" maxlength="1000" placeholder="Trà sữa&#10;Cà phê">' + esc(WH.extra) + "</textarea></label></div></div>";
}
function spin() {
  const l = whList(); if (WH.busy || l.length < 2) return;
  const i = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * l.length);
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, to = 360 - (i + .5) * 360 / l.length;
  WH.rot = (Math.ceil(WH.rot / 360) + (still ? 0 : 5)) * 360 + to; WH.res = ""; WH.busy = true;
  const g = $("#wh-g"); if (!still) g.style.transition = "transform 4s cubic-bezier(.15,.8,.2,1)"; g.style.transform = "rotate(" + WH.rot + "deg)";
  $("#wh-go").disabled = true; $(".wh-res").textContent = "";
  setTimeout(() => { WH.busy = false; WH.rot %= 360; WH.res = l[i]; pending = false; render(); }, still ? 50 : 4100);
}

/* ================= góp ý trang web, hòm thư ẩn danh ================= */
const FBK = { bug: ["🐞", "Báo lỗi"], idea: ["💡", "Ý tưởng"], khac: ["💬", "Khác"] }, FBS = { new: ["Mới nhận", "self"], doing: ["Đang làm", "chg"], done: ["Đã xong", "offl"], no: ["Chưa làm được", "cancel"] };
function feedbackHTML() {
  const ad = isAdmin(), box = featOn("anon");
  const l = XC.feedback.slice().sort((a, b) => (a.st === "done" || a.st === "no") - (b.st === "done" || b.st === "no") || b.at - a.at);
  return '<div class="spread"><h2>Góp ý trang web</h2><button type="button" class="primary" data-fb-new>+ Báo lỗi, góp ý</button></div><p class="sub">Thấy lỗi, thấy chỗ khó dùng hoặc muốn có thêm gì thì ghi vào đây. Cả lớp cùng thấy, và thấy góp ý đã được xử lý tới đâu.</p>'
    + (DB.denied.has("feedback") ? deniedHTML : l.length ? '<div class="feed">' + l.map(x => { const k = FBK[x.k] || FBK.khac, s = FBS[x.st] || FBS.new; return '<article class="card qcard"><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 28) + "<div><b>" + esc(dispName(x.h)) + '</b> <span class="muted small">' + k[0] + " " + k[1] + '</span> <span class="tag ' + s[1] + '">' + s[0] + '</span><div class="small muted">' + relTime(x.at) + (ad && x.dev ? " · " + esc(x.dev) : "") + "</div></div></div>"
      + '<p class="post-t">' + linkify(x.t) + "</p>" + (AV_OK.test(x.img || "") ? '<button type="button" class="news-img fb-img" data-fb-img="' + esc(x.id) + '" aria-label="Phóng to ảnh"><img src="' + x.img + '" alt="Ảnh kèm góp ý" loading="lazy"></button>' : "") + (x.rep ? '<div class="ans best"><div class="pin-tag">Admin trả lời</div><p class="post-t">' + linkify(x.rep) + "</p></div>" : "")
      + (ad ? '<div class="row small"><button type="button" class="sm" data-fb-rep="' + esc(x.id) + '">Trả lời, đổi trạng thái</button><button type="button" class="link-btn danger" data-fb-del="' + esc(x.id) + '">Xóa</button></div>' : "") + "</article>"; }).join("") + "</div>" + moreBtn("feedback") : '<p class="muted">Chưa có góp ý nào.</p>')
    + (box || ad ? '<h2>Hòm thư ẩn danh</h2><p class="sub">Góp ý về lớp mà không muốn để tên. Trang không lưu tên, không ghi vào lịch sử, chỉ lưu ngày gửi. Chỉ admin đọc được.' + (ad && !box ? " <b>Đang tắt</b>, bật ở Quản lý → Tính năng." : "") + "</p>"
      + (box ? '<form id="f-anon" class="card panel">' + area("an-t", "Nội dung", "", 2000, 3) + '<div><button type="submit" class="primary">Gửi ẩn danh</button></div></form>' : "")
      + (ad ? XC.anon.map(x => '<div class="card qcard"><p class="post-t">' + linkify(x.t) + '</p><div class="row small muted"><span>' + fmt(new Date(x.at)) + '</span><button type="button" class="link-btn danger" data-an-del="' + esc(x.id) + '">Xóa</button></div></div>').join("") : "") : "");
}
function openFeedback() {
  let img = ""; const dev = deviceName() + ", màn hình " + innerWidth + "×" + innerHeight + ", " + document.documentElement.dataset.theme;
  simpleDialog("Báo lỗi, góp ý", '<label class="f" for="fb-k">Loại<select id="fb-k">' + Object.keys(FBK).map(k => '<option value="' + k + '">' + FBK[k][0] + " " + FBK[k][1] + "</option>").join("") + "</select></label>" + area("fb-t", "Nội dung", "", 3000, 5, "Lỗi thì ghi: đang ở trang nào, bấm gì, thấy gì")
    + '<label class="f" for="fb-i">Ảnh chụp màn hình (không bắt buộc)<input type="file" id="fb-i" accept="image/*"></label><p class="sub" style="margin:0">Gửi kèm: ' + esc(dev) + ".</p>", "Gửi", () => {
    const t = val("#fb-t", 3000); if (!t) { toast("Nhập nội dung."); return false; }
    const d = { h: me(), k: $("#fb-k").value, t, dev, at: Date.now() }; if (img) d.img = img;
    colWrite("feedback", uid(), d, "Đã gửi. Cảm ơn bạn!");
  });
  $("#fb-i").addEventListener("change", async e => { const f = e.target.files[0], go = $('#f-sd [type="submit"]'); img = ""; if (!f) return; go.disabled = true; try { img = await shrinkPhoto(f, 150000); } catch (ex) { toast("Không đọc được ảnh này."); } go.disabled = false; });
}
function openFeedbackReply(id) {
  const x = XC.feedback.find(y => y.id === id); if (!x) return;
  simpleDialog("Trả lời góp ý", '<p class="post-t small muted" style="margin:0">' + esc(shortT(x.t, 300)) + '</p><label class="f" for="fr-s">Trạng thái<select id="fr-s">' + Object.keys(FBS).map(k => '<option value="' + k + '"' + (k === (x.st || "new") ? " selected" : "") + ">" + FBS[k][0] + '</option>').join("") + '</select></label><label class="f" for="fr-t">Trả lời (không bắt buộc)<textarea id="fr-t" rows="3" maxlength="1000">' + esc(x.rep || "") + "</textarea></label>", "Lưu", () => { colWrite("feedback", id, { st: $("#fr-s").value, rep: val("#fr-t", 1000) }, "Đã lưu"); });
}
/* Mã ngẫu nhiên hoàn toàn (uid() có chứa giờ gửi) và chỉ lưu ngày, để không dò ra người gửi qua lịch sử vào trang */
async function sendAnon() {
  const ta = $("#an-t"), t = ta.value.trim().slice(0, 2000); if (!t) return;
  const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
  ta.blur(); if (await colWrite("anon", id, { t, at: Math.floor(Date.now() / 864e5) * 864e5 }, "Đã gửi ẩn danh")) { const n = $("#an-t"); if (n) n.value = ""; }
}

/* ================= blog chia sẻ kiến thức ================= */
/* blog/{id}: bài viết Markdown (md). Ảnh trong bài ở blogimg/{mã}, viết là ![chú thích](#img-mã), chỉ tải khi mở bài.
   Markdown → HTML bằng marked, lọc mã độc bằng DOMPurify (js/vendor), chỉ tải hai thư viện này khi mở blog. */
const canBlog = real => featOn("blog") || (real ? session.realAdmin : isAdmin());
const BIMG = {}, BOLD = {};
let mdReady = null, blG = "";
function loadMd() {
  const add = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  return mdReady || (mdReady = Promise.all([add("js/vendor/marked.min.js"), add("js/vendor/purify.min.js")]).catch(e => { mdReady = null; throw e; }));
}
async function mdInto(el, md) {
  try { await loadMd(); } catch (e) { el.textContent = md; return; }
  /* Bỏ id, class, data-*: bài viết không được đụng vào các nút và hộp thoại của trang */
  const f = DOMPurify.sanitize(marked.parse(md, { gfm: true, breaks: true }), { USE_PROFILES: { html: true }, ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "option", "label", "dialog", "video", "audio", "map", "area"], FORBID_ATTR: ["style", "id", "class", "name", "tabindex", "background", "srcset", "popover", "popovertarget"] });
  /* Link ảnh để trần thì hiện luôn thành ảnh */
  const dec = s => { try { return decodeURI(s); } catch (e) { return s; } };
  $$("a", f).forEach(a => {
    const u = a.getAttribute("href") || ""; if (!/^https:\/\//i.test(u) || dec(a.textContent.trim()) !== dec(u)) return;
    if (!/^[^?#]+\.(jpe?g|png|gif|webp|avif)([?#].*)?$/i.test(u)) {
      /* Link không có đuôi ảnh, đứng riêng một dòng: thử tải như ảnh, được thì đổi thành ảnh, không thì giữ nguyên link */
      const edge = n => !n || n.nodeName === "BR" || (n.nodeType === 3 && !n.data.trim());
      if (!edge(a.previousSibling) || !edge(a.nextSibling)) return;
      const t = new Image(); t.alt = ""; t.referrerPolicy = "no-referrer"; t.onload = () => { if (t.naturalWidth > 1) a.replaceWith(t); }; t.src = u; return;
    }
    const i = document.createElement("img"); i.src = u; i.alt = ""; a.replaceWith(i);
  });
  $$("a", f).forEach(a => { if (/^https?:|^mailto:/i.test(a.getAttribute("href") || "")) { a.target = "_blank"; a.rel = "noopener"; } else a.removeAttribute("href"); });
  $$("img", f).forEach(i => {
    const src = i.getAttribute("src") || "", m = /^#img-([a-z0-9]+)$/.exec(src);
    if (m) { i.removeAttribute("src"); blogImg(m[1]).then(d => { if (d) i.src = d; else i.alt = "(không tải được ảnh)"; }); } else if (!/^https:/i.test(src)) i.remove(); else {
      i.loading = "lazy"; i.referrerPolicy = "no-referrer";
      /* Ảnh không tải được (trang nguồn chặn, link không phải ảnh): để lại link bấm vào xem */
      i.addEventListener("error", () => { if (i.closest("a")) { i.replaceWith(i.alt || src); return; } const a = document.createElement("a"); a.href = src; a.target = "_blank"; a.rel = "noopener"; a.textContent = (i.alt ? i.alt + ": " : "") + src; i.replaceWith(a); }, { once: true });
    }
  });
  $$("table", f).forEach(t => { const d = document.createElement("div"); d.className = "tablebox"; t.replaceWith(d); d.append(t); });
  $$("pre", f).forEach(p => {
    const d = document.createElement("div"), b = document.createElement("button"), t = p.textContent; d.className = "codebox"; b.type = "button"; b.className = "sm"; b.textContent = "Chép";
    b.addEventListener("click", () => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast("Đã chép"), () => toast("Không chép được, hãy chép tay."))); p.replaceWith(d); d.append(p, b);
  });
  el.replaceChildren(f);
}
async function docGet(col, id) { return DB.mode === "firebase" ? (await DB.fs.collection(col).doc(id).get()).data() : store.get("khdl-demo-" + col, {})[id]; }
async function blogImg(id) {
  if (!BIMG[id]) try { const d = await docGet("blogimg", id); if (d && AV_OK.test(d.img || "")) BIMG[id] = d.img; } catch (e) { console.error(e); }
  return BIMG[id];
}
const blogOf = id => XC.blog.find(x => x.id === id) || BOLD[id];
/* Bỏ ký hiệu Markdown để hiện đoạn đầu bài */
const mdPlain = s => String(s || "").slice(0, 2000).replace(/```[\s\S]*?(```|$)/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\s*(#+|>|[-*+]|\d+\.)\s+/gm, "").replace(/[*_`~|]/g, "");
function blogHTML(id) {
  const lock = isAdmin() && !featOn("blog") ? '<div class="strip"><span>🔒 Chỉ mình bạn thấy Blog.</span> <a href="#quan-ly">Mở cho cả lớp ở tab Quản lý</a></div>' : "";
  if (DB.denied.has("blog")) return "<h2>Blog</h2>" + deniedHTML;
  if (id) {
    const x = blogOf(id); if (!x) return '<p><a href="#blog">← Blog</a></p><p class="muted" id="bl-wait">Đang tải bài viết…</p>';
    return '<p><a href="#blog">← Blog</a></p>' + lock + '<article class="card blog"><h2>' + esc(x.t) + '</h2><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 32) + "<div><b>" + esc(dispName(x.h)) + '</b><div class="small muted">' + fmt(new Date(x.at)) + (x.g ? " · " + esc(x.g) : "") + (x.ed ? " · sửa " + fmtTime(x.ed) : "") + '</div></div></div><div class="md" id="bl-md">Đang tải…</div>'
      + (canManage(x.h) ? '<div class="row small"><button type="button" class="sm" data-bl-edit="' + esc(x.id) + '">Sửa bài</button><button type="button" class="link-btn danger" data-bl-del="' + esc(x.id) + '">Xóa</button></div>' : "") + "</article>";
  }
  const gs = Array.from(new Set(XC.blog.map(x => x.g).filter(Boolean))); if (blG && !gs.includes(blG)) blG = "";
  const l = XC.blog.filter(x => !blG || x.g === blG), chip = (v, n) => '<button type="button" class="preset" data-bl-g="' + esc(v) + '" aria-pressed="' + (v === blG) + '">' + esc(n) + "</button>";
  return '<div class="spread"><h2>Blog</h2><button type="button" class="primary" data-bl-new>+ Viết bài</button></div>' + lock + '<p class="sub">Chia sẻ kiến thức: hướng dẫn, mẹo, ghi chép. Viết bằng Markdown hoặc tải file .md lên.</p>'
    + (gs.length ? '<div class="presets">' + chip("", "Tất cả") + gs.map(g => chip(g, g)).join("") + "</div>" : "")
    + (l.length ? '<div class="feed">' + l.map(x => '<a class="card bl-i" href="#blog-' + esc(x.id) + '"><h3>' + esc(x.t) + '</h3><div class="small muted">' + esc(dispName(x.h)) + " · " + fmt(new Date(x.at)) + (x.g ? " · " + esc(x.g) : "") + "</div><p>" + esc(shortT(mdPlain(x.md), 180)) + "</p></a>").join("") + "</div>" + moreBtn("blog") : '<p class="muted">Chưa có bài nào.</p>');
}
const MDB = [["B", "**", "**", "Đậm"], ["I", "*", "*", "Nghiêng"], ["Tiêu đề", "\n## ", "", "Tiêu đề"], ["• Danh sách", "\n- ", "", "Danh sách"], ["Lệnh", "`", "`", "Lệnh ngắn trong dòng"], ["Khối code", "\n```bash\n", "\n```\n", "Khối code nhiều dòng"], ["Link", "[", "](https://)", "Link"], ["Link ảnh", "\n![ảnh](", "https://)\n", "Ảnh từ một link trên mạng"]];
/* Thanh nút Markdown và ô xem trước (#be-v), dùng chung cho blog và tóm tắt phim. extra = nút thêm */
const mdBarHTML = (ids, extra) => '<div class="md-bar">' + ids.map(i => '<button type="button" class="sm" data-md="' + i + '" title="' + MDB[i][3] + '">' + MDB[i][0] + "</button>").join("") + extra + '<button type="button" class="sm" id="be-p" aria-pressed="false">Xem trước</button></div>';
function mdTools(ta, keep) {
  const ins = (a, b) => { const s = ta.selectionStart, e = ta.selectionEnd, mid = ta.value.slice(s, e); if (a[0] === "\n" && (!s || ta.value[s - 1] === "\n")) a = a.slice(1); ta.setRangeText(a + mid + b, s, e, "end"); ta.focus(); ta.selectionStart = s + a.length; ta.selectionEnd = s + a.length + mid.length; if (keep) keep(); };
  const view = on => { $("#be-v").hidden = !on; ta.hidden = on; $("#be-p").setAttribute("aria-pressed", on); $("#be-p").textContent = on ? "Viết tiếp" : "Xem trước"; if (on) mdInto($("#be-v"), ta.value); };
  $$("[data-md]", $("#dlg")).forEach(b => b.addEventListener("click", () => { view(false); const m = MDB[+b.dataset.md]; ins(m[1], m[2]); }));
  $("#be-p").addEventListener("click", () => view(!ta.hidden));
  return { ins, view };
}
function openBlogEditor(id) {
  if (me() === ADMIN_HASH && !session.realAdmin) { toast("Bạn là admin: bấm \"Đăng nhập admin\" ở góc trên để viết blog."); return; }
  const x = (id && blogOf(id)) || {}, key = "khdl-blog-draft-" + (id || "new"), dr = store.get(key, null), v = dr || { t: x.t, g: x.g, md: x.md }, dlg = $("#dlg");
  const gs = Array.from(new Set(XC.blog.map(y => y.g).filter(Boolean)));
  dlg.classList.add("wide"); dlg.addEventListener("close", () => dlg.classList.remove("wide"), { once: true });
  dlg.innerHTML = '<form method="dialog" id="f-bl"><div class="dlg-h"><h3>' + (id ? "Sửa bài" : "Viết bài") + '</h3><button type="button" class="x big" id="bl-x" aria-label="Đóng">' + ICON.x + "</button></div>"
    + (dr ? '<div class="strip"><span>Đã mở lại bản nháp chưa đăng.</span> <button type="button" class="link-btn" id="bl-drop">Bỏ bản nháp</button></div>' : "")
    + '<div class="grid-form"><label class="f" for="be-t">Tiêu đề<input type="text" id="be-t" maxlength="150" value="' + esc(v.t || "") + '" placeholder="Ví dụ: Git và GitHub cho người mới" required></label><label class="f" for="be-g">Chủ đề (không bắt buộc)<input type="text" id="be-g" maxlength="40" list="be-gl" value="' + esc(v.g || "") + '" placeholder="GitHub"></label></div><datalist id="be-gl">' + gs.map(g => '<option value="' + esc(g) + '">').join("") + "</datalist>"
    + mdBarHTML(MDB.map((_, i) => i), '<label class="btn sm" for="be-i">Ảnh</label><input type="file" id="be-i" accept="image/*" class="vh"><label class="btn sm" for="be-f">Tải file .md</label><input type="file" id="be-f" accept=".md,.markdown,.txt,text/markdown,text/plain" class="vh">')
    + '<textarea id="be-m" class="md-in" aria-label="Nội dung bài viết" maxlength="300000" placeholder="Viết ở đây. Dùng các nút ở trên nếu chưa quen Markdown.">' + esc(v.md || "") + '</textarea><div class="md card" id="be-v" hidden></div>'
    + '<p class="sub" style="margin:0">Bản nháp tự lưu trên máy này. File PDF, Word thì tải lên Drive rồi chèn link.</p><div class="row"><button class="primary" type="submit" id="be-go">' + (id ? "Lưu" : "Đăng bài") + '</button><button type="button" id="be-c">Đóng, viết sau</button></div></form>';
  dlg.showModal();
  const ta = $("#be-m"), keep = () => store.set(key, { t: $("#be-t").value, g: $("#be-g").value, md: ta.value });
  $("#f-bl").addEventListener("input", keep);
  const { ins, view } = mdTools(ta, keep);
  ["#bl-x", "#be-c"].forEach(s => $(s).addEventListener("click", () => dlg.close()));
  if (dr) $("#bl-drop").addEventListener("click", () => { if (confirm("Bỏ bản nháp này?")) { store.del(key); dlg.close(); } });
  $("#be-f").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (f.size > 600000) { toast("File quá lớn (tối đa khoảng 600 KB chữ)."); return; }
    if (ta.value.trim() && !confirm("Thay nội dung đang viết bằng file " + f.name + "?")) return;
    const s = (await f.text()).replace(/^\uFEFF/, "").replace(/\r\n/g, "\n"), h1 = /^\s*#\s+(.+)\n?/.exec(s);
    if (!$("#be-t").value.trim()) { $("#be-t").value = (h1 ? h1[1] : f.name.replace(/\.\w+$/, "")).slice(0, 150); ta.value = h1 ? s.slice(h1[0].length) : s; } else ta.value = s;
    view(false); keep();
  });
  $("#be-i").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return; toast("Đang thêm ảnh…");
    try {
      const img = await shrinkPhoto(f, 200000), iid = uid(), d = { img, h: me(), at: Date.now() };
      if (DB.mode === "firebase") await DB.fs.collection("blogimg").doc(iid).set(d); else { const a = store.get("khdl-demo-blogimg", {}); a[iid] = d; if (!store.set("khdl-demo-blogimg", a)) throw new Error("Bộ nhớ máy đầy"); }
      BIMG[iid] = img; view(false); ins("\n![", "ảnh](#img-" + iid + ")\n"); toast("Đã chèn ảnh");
    } catch (ex) { if (ex && ex.code) saveErr(ex); else toast("Không đọc được ảnh này."); }
  });
  $("#f-bl").addEventListener("submit", async e => {
    e.preventDefault(); const t = val("#be-t", 150), md = ta.value.trim();
    if (!t || !md) { toast("Nhập tiêu đề và nội dung."); return; }
    if (new Blob([md]).size > 900000) { toast("Bài quá dài. Hãy tách thành nhiều bài."); return; }
    const d = { h: x.h || me(), t, g: val("#be-g", 40), md, at: x.at || Date.now() }, nid = id || uid(); if (id) d.ed = Date.now();
    $("#be-go").disabled = true;
    if (await colWrite("blog", nid, d, id ? "Đã lưu" : "Đã đăng bài")) { store.del(key); delete BOLD[nid]; dlg.close(); location.hash = "blog-" + nid; } else $("#be-go").disabled = false;
  });
}

/* ================= tìm kiếm toàn trang ================= */
/* Tìm trên dữ liệu trang đã tải, không phân biệt dấu và hoa thường. Mọi từ đều phải có mặt. */
const plain = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();
let sQ = "";
function searchItems() {
  const out = [], add = (k, t, x, href, at) => { if (t) out.push({ k, t: String(t), x: x || "", href, at: at || 0 }); }, cn = c => (C[c] || {}).n || "";
  Object.keys(C).forEach(c => add("Môn học", C[c].n, [C[c].gv, C[c].desc, C[c].why].join(" "), "#mon-" + c));
  allMats().forEach(x => add("Tài liệu", x.t || x.u, cn(x.c), x.u, x.at));
  profItems("tips", x => C[x.c]).forEach(x => add(x.k === "code" ? "Code" : TIPK[x.k] || "Kinh nghiệm", x.t, cn(x.c), "#mon-" + x.c, x.at));
  profItems("notes", x => C[x.c] && safeUrl(x.u)).forEach(x => add("Slide, ghi chép", x.t, cn(x.c) + " " + slotName(x.s), safeUrl(x.u), x.at));
  activeProfiles().forEach(([h, p]) => { for (const k in (p.sums || {})) { const s = sessionByKey(k); if (s && s.c && p.sums[k].t) add("Tóm tắt buổi học", p.sums[k].t, slotName(k) + " " + dispName(h), "#mon-" + s.c, p.sums[k].at); } });
  const an = allAns(); allQs().forEach(x => add("Hỏi đáp", x.t, cn(x.c) + " " + an.filter(a => a.q === x.id).map(a => a.t).join(" "), "#hoi-" + x.id, x.at));
  allEvents().forEach(x => add(KIND[x.k] || "Hạn nộp", x.t, cn(x.c) + " " + (x.note || "") + " " + fmtTime(x.due), "#han-nop", x.at));
  feedItems().forEach(x => add(x.admin ? "Thông báo" : "Bảng tin", x.t, "", "#tin-" + x.id, x.at));
  if (canBlog()) XC.blog.forEach(x => add("Blog", x.t, (x.g || "") + " " + x.md, "#blog-" + x.id, x.at));
  allPolls().forEach(x => add("Bình chọn", x.q, x.opts.join(" "), "#binh-chon", x.at));
  livePosts().forEach(x => add("Rủ nhau", x.t, x.place, "#ru-nhau", x.at));
  allGrp().forEach(x => add("Ghép nhóm", x.t, cn(x.c) + " " + (x.sk || ""), "#ghep-nhom", x.at));
  allLend().forEach(x => add("Mượn đồ", x.t, x.note, "#muon-do", x.at));
  allBills().forEach(x => add("Khoản thu", x.t, x.note, "#chia-tien", x.at));
  FUND.forEach(x => add("Sổ quỹ", x.t, [x.who, x.note].join(" "), "#so-quy", x.at));
  CHAT.forEach(x => add("Chat", x.t, dispName(x.h), "#chat", x.at));
  if (canMovies()) MOVIES.forEach(x => add("Phim", x.t, [x.g, x.sum, qaOf(x).map(q => q.q + " " + (q.a || "")).join(" ")].join(" "), "#phim-" + x.id, x.at));
  allMembers().forEach(m => add("Thành viên", m.n, "", "#thanh-vien"));
  return out;
}
function searchRes() {
  const ws = plain(sQ).split(/\s+/).filter(Boolean); if (!ws.length) return '<p class="muted">Gõ tên môn, tên tài liệu, nội dung thông báo… Không cần gõ dấu.</p>';
  const hit = searchItems().map(x => { const t = plain(x.t), a = t + " " + plain(x.x + " " + x.k); return ws.every(w => a.includes(w)) ? Object.assign(x, { s: ws.filter(w => t.includes(w)).length }) : null; }).filter(Boolean).sort((a, b) => b.s - a.s || b.at - a.at);
  return hit.length ? '<p class="small muted">' + hit.length + " kết quả" + (hit.length > 50 ? ", hiện 50 kết quả đầu" : "") + '</p><ul class="s-res">' + hit.slice(0, 50).map(x => '<li><a href="' + esc(x.href) + '"' + (/^http/.test(x.href) ? ' target="_blank" rel="noopener"' : "") + '><span class="tag self">' + esc(x.k) + "</span> <b>" + esc(shortT(x.t, 140)) + "</b>" + (x.x.trim() ? '<span class="small muted">' + esc(shortT(mdPlain(x.x), 110)) + "</span>" : "") + "</a></li>").join("") + "</ul>" : '<p class="muted">Không tìm thấy gì.</p>';
}
const searchHTML = () => '<h2>Tìm kiếm</h2><input type="search" id="s-q" value="' + esc(sQ) + '" placeholder="Tìm trong cả trang…" aria-label="Tìm trong cả trang" autocomplete="off"><div id="s-r" aria-live="polite">' + searchRes() + "</div>";

/* ================= thông báo (chuông) ================= */
/* Gom mọi thứ mới trong 30 ngày: thông báo của admin, bảng tin, bình chọn, rủ nhau, lịch thi/hạn nộp mới.
   Đã đọc / chưa đọc lưu trong hồ sơ (rd), nên đổi máy vẫn giữ. Không tính bài của chính mình. */
/* Thông báo của admin (khdl/state, own = "") và của thành viên (hồ sơ người đăng, ntc) */
function allNotices() {
  const out = STATE.notices.map(n => Object.assign({}, n, { h: n.h || ADMIN_HASH, own: "" }));
  activeProfiles().forEach(([h, p]) => { for (const id in (p.ntc || {})) { const x = p.ntc[id]; if (x && x.text) out.push({ id, text: String(x.text), at: x.at || 0, h, own: h }); } });
  return out;
}
const canDelNotice = own => own ? canManage(own) : session.realAdmin;
const noticesSorted = () => allNotices().sort((a, b) => (b.at || 0) - (a.at || 0));
function notifItems() {
  const out = [], since = Date.now() - 30 * 864e5, h0 = me();
  allNotices().forEach(n => out.push({ id: "n_" + n.id, ic: "📢", k: "Thông báo", who: n.own ? dispName(n.own) : "Admin lớp", t: n.text || "", at: n.at || 0, href: "#bang-tin", own: n.h === h0, pop: true, src: n }));
  /* Những thứ liên quan việc học: ảnh slide, ghi chép, đề cũ, kinh nghiệm, code */
  activeProfiles().forEach(([h, p]) => {
    for (const id in (p.notes || {})) {
      const x = p.notes[id], s = x && sessionByKey(x.s);
      if (x && x.at && safeUrl(x.u) && C[x.c]) out.push({ id: "s_" + id, ic: "📷", k: "Ảnh slide, ghi chép", who: dispName(h) + " · " + C[x.c].n, t: (x.t || "Link") + (s ? " · buổi " + s.slot.day.toLowerCase() + " " + fmtShort(s.at) : ""), at: x.at, href: "#mon-" + x.c, own: h === h0 });
    }
    for (const id in (p.tips || {})) {
      const x = p.tips[id];
      if (x && x.at && x.t && C[x.c]) out.push({ id: "k_" + id, ic: x.k === "code" ? "💻" : "📝", k: x.k === "code" ? "Code, notebook" : (TIPK[x.k] || "Kinh nghiệm"), who: dispName(h) + " · " + C[x.c].n, t: x.t, at: x.at, href: "#mon-" + x.c, own: h === h0 });
    }
  });
  NEWS.forEach(x => out.push({ id: "b_" + x.id, ic: "📰", k: "Bảng tin", who: dispName(x.h), t: x.t || "(ảnh)", at: x.at, href: "#tin-" + x.id, own: x.h === h0, pop: true, src: x }));
  allPolls().forEach(p => out.push({ id: "p_" + p.id, ic: "🗳️", k: "Bình chọn", who: p.own ? dispName(p.own) : "Admin lớp", t: p.q, at: p.at || 0, href: "#binh-chon", own: p.own === h0 }));
  livePosts().forEach(x => out.push({ id: "r_" + x.id, ic: (PK[x.k] || PK.khac)[0], k: "Rủ nhau", who: dispName(x.h), t: x.t + (x.when ? " · " + relTime(x.when) : ""), at: x.at || 0, href: "#ru-nhau", own: x.h === h0 }));
  allBills().forEach(b => { if (!b.closed && b.ppl.includes(h0)) out.push({ id: "m_" + b.id, ic: "💸", k: "Chia tiền", who: dispName(b.own), t: b.t + " · " + money(b.per) + (billStatus(b, h0) === "due" ? " · bạn chưa chuyển" : ""), at: b.at || 0, href: "#chia-tien", own: b.own === h0 }); });
  const Q = allQs();
  Q.forEach(x => out.push({ id: "q_" + x.id, ic: "❓", k: "Hỏi đáp", who: dispName(x.h) + " · " + C[x.c].n, t: x.t, at: x.at, href: "#hoi-" + x.id, own: x.h === h0 }));
  allAns().forEach(a => { const q = Q.find(x => x.id === a.q); if (q && q.h === h0) out.push({ id: "a_" + a.id, ic: "💬", k: "Trả lời câu hỏi của bạn", who: dispName(a.h), t: a.t, at: a.at, href: "#hoi-" + q.id, own: a.h === h0 }); });
  activeProfiles().forEach(([h, p]) => { for (const k in (p.sums || {})) { const s = sessionByKey(k), x = p.sums[k]; if (s && s.c && x.at) out.push({ id: "y_" + k + h.slice(0, 8), ic: "📝", k: "Tóm tắt buổi học", who: dispName(h), t: slotName(k), at: x.at, href: "#mon-" + s.c, own: h === h0 }); } });
  allGrp().forEach(x => { if (!x.closed) out.push({ id: "j_" + x.id, ic: "🤝", k: "Ghép nhóm", who: dispName(x.h), t: GK[x.k] + ": " + x.t, at: x.at, href: "#ghep-nhom", own: x.h === h0 }); });
  allLend().forEach(x => { if (x.k === "can") out.push({ id: "u_" + x.id, ic: "📚", k: "Cần mượn", who: dispName(x.h), t: x.t, at: x.at, href: "#muon-do", own: x.h === h0 }); });
  if (canBlog()) XC.blog.forEach(x => out.push({ id: "w_" + x.id, ic: "✍️", k: "Blog", who: dispName(x.h), t: x.t, at: x.at, href: "#blog-" + x.id, own: x.h === h0 }));
  if (isAdmin()) {
    XC.feedback.forEach(x => out.push({ id: "g_" + x.id, ic: (FBK[x.k] || FBK.khac)[0], k: "Góp ý trang web", who: dispName(x.h), t: x.t, at: x.at, href: "#gop-y", own: x.h === h0 }));
    XC.anon.forEach(x => out.push({ id: "h_" + x.id, ic: "✉️", k: "Hòm thư", who: "Ẩn danh", t: x.t, at: x.at, href: "#gop-y", own: false }));
  }
  FUND.forEach(x => { if (FK[x.k]) out.push({ id: "f_" + x.id, ic: FK[x.k][0], k: "Sổ quỹ", who: dispName(x.h), t: FK[x.k][1] + ": " + x.t + " · " + money(x.amt), at: x.at, href: "#so-quy", own: x.h === h0 }); });
  allEvents().forEach(e => { if (e.at && e.due) out.push({ id: "e_" + e.id, ic: "⏰", k: KIND[e.k] || "Hạn nộp", who: (e.own ? dispName(e.own) + " · " : "") + (C[e.c] ? C[e.c].n : ""), t: e.t + " · " + (e.k === "thi" ? "thi " : "hạn ") + relTime(e.due), at: e.at, href: "#han-nop", own: (e.own || e.h) === h0 }); });
  /* Tài liệu mới, buổi học bị đổi (của admin hoặc của bạn khác) */
  allMats().forEach(m => { if (m.at) out.push({ id: "t_" + m.id, ic: "📚", k: "Tài liệu", who: (m.own ? dispName(m.own) + " · " : "") + C[m.c].n, t: m.t || m.u, at: m.at, href: "#mon-" + m.c, own: m.own === h0 }); });
  Object.keys(MOV).forEach(key => { const o = MOV[key]; if (o.at) { const s = sessionByKey(key); if (s && s.c) out.push({ id: "l_" + key + "_" + o.at, ic: "📅", k: "Đổi lịch", who: o.by ? dispName(o.by) : "Admin lớp", t: C[s.c].n + " · " + s.slot.day + " " + fmtShort(s.at) + " " + s.slot.part.toLowerCase() + ": " + MODE_LABEL[s.mode] + (s.gio ? ", bắt đầu " + s.gio : "") + (s.room && s.mode === "off" ? ", " + s.room : "") + (s.note ? " · " + s.note : ""), at: o.at, href: "#mon-" + s.c, own: o.by === h0 || (!o.by && o.h === h0) }); } });
  return out.filter(x => x.at > since && !x.own).sort((a, b) => b.at - a.at).slice(0, 60);
}
const rdDone = new Set();
const readMap = () => P(me()).rd || {};
const isUnread = it => !readMap()[it.id];
const unreadCount = () => notifItems().filter(isUnread).length;
/* Hộp "Tin mới" bật lên đúng 1 lần cho mỗi tin: đóng rồi thì không bật lại, dù đã đọc hay chưa */
const popBase = () => Math.max(P(me()).pop || 0, store.get("khdl-pop", 0), store.get("khdl-notice-seen", 0)) || Date.now() - 7 * 864e5;
let popupDone = false;

/* ================= birthdays ================= */
/* Sinh nhật trong 7 ngày tới (chỉ khi admin bật tính năng) */
function birthdaysSoon() {
  if (!bdayOn()) return [];
  const today = dayStart(new Date()), out = [];
  activeProfiles().forEach(([h, p]) => {
    const m = /^(\d{2})-(\d{2})$/.exec(p.bd || ""); if (!m) return;
    let d = new Date(today.getFullYear(), +m[1] - 1, +m[2]);
    if (d < today) d = new Date(today.getFullYear() + 1, +m[1] - 1, +m[2]);
    const days = Math.round((d - today) / 864e5);
    if (days <= 7) out.push({ h, d, days });
  });
  return out.sort((a, b) => a.days - b.days);
}

/* ================= routing ================= */
const FEAT_N = { bday: "Sinh nhật", movies: "Phim cho cả lớp", duty: "Trực nhật", album: "Album", blog: "Blog", anon: "Hòm thư ẩn danh" };
/* Menu 2 tầng: nhóm ở hàng trên, mục của nhóm đang mở ở hàng dưới. Thêm trang mới thì thêm vào TABS và vào một nhóm. */
const GROUPS = [
  ["Lịch học", ["tuan", "hk", "han-nop", "so-do"]],
  ["Học tập", ["tai-lieu", "hoi-dap", "ghep-nhom", "blog"]],
  ["Cộng đồng", ["bang-tin", "chat", "binh-chon", "ru-nhau", "album", "phim"]],
  ["Lớp", ["chia-tien", "muon-do", "truc-nhat", "vong-quay", "thanh-vien"]],
  ["Quản lý", ["quan-ly", "gop-y", "lich-su"]]
];
const TABS = [
  { id: "tuan", n: "2 tuần tới" },
  { id: "hk", n: "Học kỳ" },
  { id: "tai-lieu", n: "Môn học" },
  { id: "han-nop", n: "Thi & hạn nộp" },
  { id: "bang-tin", n: "Bảng tin" },
  { id: "chat", n: "Chat" },
  { id: "binh-chon", n: "Bình chọn" },
  { id: "ru-nhau", n: "Rủ nhau" },
  { id: "chia-tien", n: "Chia tiền" },
  { id: "phim", n: "Phim", show: () => canMovies() },
  { id: "truc-nhat", n: "Trực nhật", show: () => featOn("duty") },
  { id: "album", n: "Album", show: () => featOn("album") },
  { id: "thanh-vien", n: "Thành viên" },
  { id: "so-do", n: "Sơ đồ trường" },
  { id: "hoi-dap", n: "Hỏi đáp" },
  { id: "ghep-nhom", n: "Ghép nhóm" },
  { id: "blog", n: "Blog", show: () => canBlog() },
  { id: "muon-do", n: "Mượn đồ" },
  { id: "vong-quay", n: "Vòng quay" },
  { id: "quan-ly", n: "Quản lý", mn: "Thông báo & học bù" },
  { id: "gop-y", n: "Góp ý" },
  { id: "lich-su", n: "Lịch sử", admin: true },
  { id: "tim", n: "Tìm kiếm" }
];
const currentSemId = () => semOf(ymd(new Date())).id;
function route() {
  const h = decodeURIComponent((location.hash || "").slice(1));
  if (h.startsWith("mon-") && C[h.slice(4)]) return { tab: "mon", k: h.slice(4) };
  if (h === "so-quy") return { tab: h };
  if (h.startsWith("blog-") && canBlog()) return { tab: "blog", k: h.slice(5) };
  if (h.startsWith("phim-") && canMovies()) return { tab: "phim", k: h.slice(5) };
  if (h.startsWith("hoi-") && h !== "hoi-dap") return { tab: "hoi-dap", focus: h };
  if (h.startsWith("tin-")) return { tab: "bang-tin", focus: h };
  if (/^hk[1-4]$/.test(h)) return { tab: h };
  if (h === "hk") return { tab: currentSemId() };
  const t = TABS.find(x => x.id === h && (!x.admin || isAdmin()) && (!x.show || x.show()));
  return { tab: t ? t.id : "tuan" };
}
const currentTab = () => route().tab;

/* ================= render ================= */
let pending = false, focusDone = "", lastTab = "", bootSeenDone = false;
function isEditing() {
  const a = document.activeElement;
  return WH.busy || ($("#dlg") && $("#dlg").open) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox");
}
function renderSoon() { if (isEditing()) pending = true; else render(); }
function flushPending() { if (pending && !isEditing()) { pending = false; render(); } }
document.addEventListener("focusout", () => setTimeout(flushPending, 50));

function render() {
  const app = $("#app");
  if (!session.user) { if (!$("#login-form")) { app.innerHTML = loginHTML(); bindLogin(); } return; }
  /* Người bị admin xóa khỏi danh sách lớp thì tự đăng xuất */
  if (DB.loaded && !memberName(session.user.h)) { logout(); return; }
  const r = route(), tab = r.tab;
  const ct = $("#ch-t"); if (ct) chatDraft = ct.value;
  loadPicks();
  buildMov();
  /* Rời Bảng tin: đánh dấu đã đọc các tin vừa xem. Lần xem trước kết thúc bằng F5 hay đóng trang thì đánh dấu lúc mở lại. */
  if (lastTab === "bang-tin" && tab !== "bang-tin") setTimeout(markNewsSeen, 0);
  if (!bootSeenDone && DB.profLoaded) {
    bootSeenDone = true;
    const pend = store.get("khdl-news-seen", []);
    if (Array.isArray(pend) && pend.length) { const p = {}; pend.forEach(k => (p[k] = 1)); store.del("khdl-news-seen"); setTimeout(() => pmine({ rd: p }), 0); }
  }
  lastTab = tab;
  const list = allSessions();
  const next = nextSession(list);
  let html = topHTML() + installHTML() + nextHTML(next) + tabsHTML(tab);
  html += '<section class="panel" id="panel">';
  if (tab === "tuan") html += agendaHTML(list, next);
  else if (tab === "tai-lieu") html += materialsHTML();
  else if (tab === "mon") html += courseHTML(r.k, list, next);
  else if (tab === "han-nop") html += eventsHTML();
  else if (tab === "bang-tin") html += newsHTML();
  else if (tab === "chat") html += chatHTML();
  else if (tab === "binh-chon") html += pollsHTML();
  else if (tab === "ru-nhau") html += postsHTML();
  else if (tab === "chia-tien") html += billsHTML();
  else if (tab === "so-quy") html += fundHTML();
  else if (tab === "hoi-dap") { if (r.focus) hdC = ""; html += askHTML(); }
  else if (tab === "ghep-nhom") html += grpHTML();
  else if (tab === "blog") html += blogHTML(r.k);
  else if (tab === "muon-do") html += lendHTML();
  else if (tab === "vong-quay") html += wheelHTML();
  else if (tab === "gop-y") html += feedbackHTML();
  else if (tab === "lich-su") html += logsHTML();
  else if (tab === "tim") html += searchHTML();
  else if (tab === "truc-nhat") html += dutyHTML();
  else if (tab === "album") html += albumHTML();
  else if (tab === "phim") html += r.k ? moviePageHTML(r.k) : moviesHTML();
  else if (tab === "thanh-vien") html += membersHTML();
  else if (tab === "so-do") html += mapHTML();
  else if (tab === "quan-ly") html += adminHTML();
  else html += semHTML(SEM.find(s => s.id === tab), next);
  html += "</section>" + footHTML();
  app.innerHTML = html;
  bindMain(tab);
  migrateAdminPolls();
  syncAlbum(); syncSubs();
  if (DB.loaded && DB.profLoaded) logVisit();
  /* Mở từ chuông vào một bài bảng tin: cuộn tới bài đó (chỉ lần đầu, lần vẽ lại sau không cuộn nữa) */
  if (r.focus && r.focus !== focusDone) { const el = document.getElementById(r.focus); if (el) { focusDone = r.focus; el.scrollIntoView({ block: "start" }); el.classList.add("flash"); } }
  maybePopup();
}

/* ---------- login ---------- */
function loginHTML() {
  return '<div class="login card">'
    + '<div class="dlg-h"><div><div class="eyebrow">Cao học Khoa học Dữ liệu · ĐH Quy Nhơn</div><h1>Lịch học của lớp</h1></div>' + themeBtn() + "</div>"
    + '<p class="hint">Nhập <b>email trường</b> của bạn để vào xem lịch, thông báo đổi lịch và tài liệu.<br>Email có dạng <b>ten82925480xx@hv.qnu.edu.vn</b>. Không cần mật khẩu.</p>'
    + '<form id="login-form" novalidate>'
    + '<label class="f" for="lg-email">Email trường<input type="email" id="lg-email" autocomplete="email" inputmode="email" placeholder="ten82925480xx@hv.qnu.edu.vn" value="' + esc(store.get("khdl-last-email", "")) + '" required></label>'
    + '<div id="lg-pw-wrap" hidden><label class="f" for="lg-pw">Mật khẩu admin<input type="password" id="lg-pw" autocomplete="current-password"></label>'
    + '<p class="muted" style="font-size:.82rem;margin:6px 0 0">Email này là admin của lớp. Nhập mật khẩu để sửa lịch, hoặc <button type="button" class="link-btn" id="lg-skip">vào xem như thành viên</button>.</p></div>'
    + '<p class="err" id="lg-err" hidden></p>'
    + '<button class="primary" type="submit" id="lg-go">Vào xem lịch</button>'
    + "</form>"
    + (DB.mode === "demo" ? '<p class="demo">Chế độ thử: trang chưa kết nối dữ liệu chung, mọi thay đổi chỉ lưu trên máy này.</p>' : "")
    + "</div>";
}
function bindLogin() {
  const form = $("#login-form");
  const err = m => { const e = $("#lg-err"); e.textContent = m; e.hidden = !m; };
  let asMember = false;
  $("#lg-skip").addEventListener("click", () => { asMember = true; form.requestSubmit(); });
  form.addEventListener("submit", async e => {
    e.preventDefault(); err("");
    const email = $("#lg-email").value.trim().toLowerCase();
    if (!/^[^@\s]+@hv\.qnu\.edu\.vn$/.test(email)) { err("Hãy nhập email trường, có đuôi @hv.qnu.edu.vn."); return; }
    const h = await sha256(email);
    await ready; /* chờ tải danh sách thành viên admin đã thêm hoặc xóa */
    if (!memberName(h)) { err("Email này chưa có trong danh sách lớp. Kiểm tra lại chính tả, hoặc nhắn admin để được thêm vào."); return; }
    if (h === ADMIN_HASH && !asMember) {
      const wrap = $("#lg-pw-wrap");
      if (wrap.hidden) { wrap.hidden = false; $("#lg-go").textContent = "Đăng nhập admin"; $("#lg-pw").focus(); return; }
      const pw = $("#lg-pw").value;
      if (!pw) { err("Nhập mật khẩu admin."); return; }
      if (DB.mode === "firebase") {
        try { await DB.auth.signInWithEmailAndPassword(email, pw); session.realAdmin = true; }
        catch (ex) { console.error(ex); if (/password|credential/.test(ex.code || "")) writeLog([{ a: "bad", t: "nhập sai mật khẩu admin (" + deviceName() + ")" }], ADMIN_HASH); err("Sai mật khẩu admin, hoặc chưa tạo tài khoản admin trên Firebase (xem README)."); return; }
      } else {
        /* Chế độ thử chỉ lưu trên máy này, không có gì cần bảo vệ nên nhập gì cũng được */
        store.set("khdl-demo-admin", true); session.realAdmin = true;
      }
    }
    session.user = { h, name: memberName(h) };
    session.preview = false;
    store.set("khdl-user", session.user);
    store.set("khdl-last-email", email);
    logVisit(h !== ADMIN_HASH ? "đăng nhập" : session.realAdmin ? "đăng nhập admin" : "vào dạng thành viên, không nhập mật khẩu");
    $("#app").innerHTML = "";
    render();
  });
  /* Đã nhớ email lần trước thì chỉ cần bấm nút */
  if ($("#lg-email").value) $("#lg-go").focus(); else $("#lg-email").focus();
}
async function logout() {
  if (session.user) { writeLog([{ a: "out", t: "(" + deviceName() + ")" }]); store.del("khdl-log-day"); }
  store.del("khdl-user"); store.del("khdl-demo-admin");
  if (DB.mode === "firebase" && DB.auth.currentUser) { try { await DB.auth.signOut(); } catch (e) {} }
  session.user = null; session.realAdmin = false; session.preview = false;
  $("#app").innerHTML = ""; history.replaceState(null, "", location.pathname); render();
}

/* ---------- chrome ---------- */
function topHTML() {
  const h = me(), n = dispName(h) || session.user.name;
  const unseen = unreadCount();
  let roleBtn = "";
  if (session.realAdmin && !session.preview) roleBtn = '<button type="button" id="preview-on" title="Xem trang giống như các bạn trong lớp đang thấy">Xem như thành viên</button>';
  else if (session.realAdmin && session.preview) roleBtn = '<span class="tag self">Đang xem như thành viên</span><button type="button" class="primary" id="preview-off">Trở về admin</button>';
  else if (h === ADMIN_HASH) roleBtn = '<button type="button" class="link-btn" id="to-admin">Đăng nhập admin</button>';
  return '<header class="top"><div><div class="eyebrow">Cao học Khoa học Dữ liệu · ĐH Quy Nhơn · 8460108</div><h1>Lịch học của lớp</h1></div>'
    + '<div class="who"><a class="btn bell" href="#tim" aria-label="Tìm kiếm" title="Tìm kiếm">' + ICON.search + "</a>" + themeBtn()
    + '<button type="button" class="bell" id="bell" aria-label="Thông báo' + (unseen ? ", " + unseen + " chưa đọc" : "") + '">' + ICON.bell
    + (unseen ? '<span class="badge">' + unseen + "</span>" : "") + "</button>"
    + '<button type="button" class="me" id="me-av" title="Sửa hồ sơ của bạn">' + avatarHTML(h, n, 32) + "<span>" + esc(n) + "</span></button>"
    + (isAdmin() ? '<span class="tag admin">Admin</span>' : "")
    + roleBtn
    + '<button type="button" id="logout">Đăng xuất</button></div></header>'
    + (DB.error ? '<p class="demo">' + esc(DB.error) + "</p>" : "")
    + (rulesOld() && session.realAdmin ? '<p class="demo"><b>Firestore Rules chưa được cập nhật</b>, nên ' + (DB.denied.has("profiles") ? "hồ sơ, số Zalo, báo vắng, bình chọn, rủ nhau, bảng tin, chat, sổ quỹ" : "một số phần mới (sổ quỹ, phim, album, blog, góp ý, lịch sử…)") + ' chưa dùng được. Vào Firebase → Firestore → Rules, dán toàn bộ file firestore.rules mới rồi bấm Publish.</p>' : "")
    + (DB.mode === "demo" ? '<p class="demo">Chế độ thử: dữ liệu chỉ lưu trên máy này. Làm theo README để cả lớp thấy cùng một lịch.</p>' : "");
}
/* Banner mời cài lên màn hình chính: nổi bật, có "Để sau"; đã cài (mở từ màn hình chính) thì không hiện nữa */
const isStandalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
function installHTML() {
  if (isStandalone() || store.get("khdl-install-done", 0) || store.get("khdl-install-later", 0) > Date.now()) return "";
  if (!installEvt && !isIOS()) return "";
  return '<div class="install"><img src="icons/icon-192.png" alt="" width="44" height="44"><div class="install-t"><b>Cài Lịch KHDL lên màn hình chính</b>'
    + "<span>Mở bằng 1 chạm như ứng dụng, xem được lịch cả khi mạng yếu.</span></div>"
    + '<div class="row">' + (installEvt ? '<button type="button" class="primary" id="install-go">Cài ngay</button>' : '<button type="button" class="primary" id="install-ios">Xem cách cài</button><button type="button" class="link-btn" id="install-done">Đã cài rồi</button>')
    + '<button type="button" class="link-btn" id="install-later">Để sau</button></div></div>';
}
function openIOSInstall() {
  const dlg = $("#dlg");
  dlg.innerHTML = '<div class="dlg-body"><h3>Cài lên iPhone, iPad</h3><ol class="rooms">'
    + "<li>Mở trang này bằng <b>Safari</b> (không dùng trình duyệt trong Zalo).</li>"
    + "<li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên đi lên) ở thanh dưới cùng.</li>"
    + "<li>Kéo xuống, chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.</li>"
    + "<li>Từ giờ mở bằng biểu tượng <b>Lịch KHDL</b> trên màn hình chính.</li></ol>"
    + '<div class="row"><button type="button" class="primary" id="ios-done">Đã cài xong</button><button type="button" id="ios-close">Đóng</button></div></div>';
  dlg.showModal();
  $("#ios-close").addEventListener("click", () => dlg.close());
  $("#ios-done").addEventListener("click", () => { store.set("khdl-install-done", 1); dlg.close(); });
}
function nextHTML(n) {
  if (!n) return '<div class="next"><span class="eyebrow">Buổi học tiếp theo</span><span>Không còn buổi học nào trên lớp. Giờ là giai đoạn thực tập và đề án.</span></div>';
  const live = n.at <= new Date();
  return '<div class="next"><span class="eyebrow">' + (live ? "Đang diễn ra" : "Buổi học tiếp theo") + '</span><a class="nb" href="#mon-' + n.c + '">' + esc(C[n.c].n) + "</a>"
    + "<span>" + n.slot.day + " " + fmt(n.at) + " · " + n.slot.part.toLowerCase() + " " + n.time + "</span>"
    + '<span class="tag ' + MODE_TAG[n.mode] + '">' + MODE_LABEL[n.mode] + "</span>"
    + (n.mode === "off" ? "<span>" + whereHTML(n) + "</span>" : "")
    + (n.changed ? '<span class="tag chg">Đã đổi</span>' : "")
    + (n.sem.status === "est" ? '<span class="tag est">Dự kiến</span>' : "")
    + onlineHTML(n, true) + (n.note ? '<span class="muted" style="flex-basis:100%">' + esc(n.note) + "</span>" : "") + "</div>";
}
function tabsHTML(tab) {
  const cur = /^hk\d$/.test(tab) ? "hk" : tab === "mon" ? "tai-lieu" : tab === "so-quy" ? "chia-tien" : tab;
  const unreadOf = pre => notifItems().filter(x => x.id.startsWith(pre) && isUnread(x)).length;
  const badge = { "bang-tin": unreadOf("b_") + unreadOf("n_"), chat: tab === "chat" ? 0 : unreadChat(), "binh-chon": pendingPolls(), "ru-nhau": unreadOf("r_"), "chia-tien": myDueBills().length, "hoi-dap": unreadOf("q_") + unreadOf("a_"), blog: unreadOf("w_"), "gop-y": unreadOf("g_") + unreadOf("h_") };
  const link = (id, n, on, c) => '<a href="#' + (id === "hk" ? currentSemId() : id) + '"' + (on ? ' aria-current="page"' : "") + ">" + n + (c ? '<span class="tb">' + c + "</span>" : "") + "</a>";
  const gs = GROUPS.map(([n, ids]) => [n, ids.map(id => TABS.find(t => t.id === id)).filter(t => (!t.admin || isAdmin()) && (!t.show || t.show()))]);
  const act = gs.find(g => g[1].some(t => t.id === cur));
  return '<nav class="tabs" aria-label="Nhóm">' + gs.map(g => link(g[1][0].id, g[0] === "Quản lý" && !isAdmin() ? "Khác" : g[0], g === act, g[1].reduce((s, t) => s + (badge[t.id] || 0), 0))).join("") + "</nav>"
    + (act ? '<nav class="subtabs" aria-label="Mục trong nhóm">' + act[1].map(t => link(t.id, (!isAdmin() && t.mn) || t.n, t.id === cur, badge[t.id])).join("") + "</nav>" : "");
}
function footHTML() {
  return '<div class="notes"><p>HK1 theo thời khóa biểu chính thức. HK2–HK4 là lịch dự kiến, xếp theo kế hoạch đào tạo (Quyết định 2016/QĐ-ĐHQN) và nhịp học của HK1. Thay đổi lịch do admin cập nhật theo thông báo của giảng viên.</p>'
    + "<p>Độ khó ★ là đánh giá tham khảo. Trang có ghi lịch sử thao tác (vào trang, thêm, sửa, xóa) để admin xử lý khi có nhầm lẫn.</p><p><a href=\"#gop-y\">🐞 Báo lỗi, góp ý cho trang web</a></p></div>";
}

/* ---------- notices ---------- */
function noticesHTML() {
  const ns = noticesSorted();
  if (!ns.length) return "";
  return '<div class="notices">' + ns.map(n => '<div class="notice"><span class="ni">' + ICON.bell + "</span><div><p>" + linkify(n.text) + "</p><time>"
    + (n.at ? fmtTime(n.at) : "") + (n.own ? " · " + esc(dispName(n.own)) : "") + "</time></div>" + (canDelNotice(n.own) ? '<button type="button" class="x" data-del-notice="' + esc(n.id) + '" aria-label="Xóa thông báo">×</button>' : "") + "</div>").join("") + "</div>";
}
/* Chuông: danh sách thông báo, đánh dấu đã đọc / chưa đọc */
function openBell() {
  const dlg = $("#dlg"); if (dlg.open) return;
  const draw = () => {
    const items = notifItems(), rd = readMap(), un = items.filter(isUnread).length;
    dlg.innerHTML = '<div class="dlg-body"><div class="dlg-h"><h3>Thông báo' + (un ? " · " + un + " chưa đọc" : "") + '</h3><button type="button" class="x big" id="nf-x" aria-label="Đóng">' + ICON.x + "</button></div>"
      + (un ? '<div><button type="button" class="link-btn" id="nf-all">Đánh dấu tất cả đã đọc</button></div>' : "")
      + (items.length ? '<div class="nfs">' + items.map(it => {
        const u = !rd[it.id];
        return '<div class="nf' + (u ? " unread" : "") + '"><span class="nf-i" aria-hidden="true">' + it.ic + "</span>"
          + '<a class="nf-b" href="' + esc(it.href) + '" data-nf-go="' + esc(it.id) + '"><span class="nf-k">' + esc(it.k) + (it.who ? " · " + esc(it.who) : "") + " · " + relTime(it.at) + "</span>"
          + '<span class="nf-t">' + esc(it.t.length > 160 ? it.t.slice(0, 160) + "…" : it.t) + "</span></a>"
          + '<button type="button" class="link-btn nf-rd" data-nf-rd="' + esc(it.id) + '">' + (u ? "Đã đọc" : "Chưa đọc") + "</button></div>";
      }).join("") + "</div>" : '<p class="muted">Chưa có thông báo nào trong 30 ngày qua.</p>')
      + "</div>";
    $("#nf-x").addEventListener("click", () => dlg.close());
    const all = $("#nf-all");
    if (all) all.addEventListener("click", () => {
      const ids = new Set(items.map(x => x.id)), p = {};
      items.forEach(x => { if (!rd[x.id]) p[x.id] = 1; });
      Object.keys(rd).forEach(k => { if (!ids.has(k)) p[k] = DEL; }); /* dọn mục cũ đã quá 30 ngày */
      pmine({ rd: p }); draw();
    });
    $$("[data-nf-rd]", dlg).forEach(b => b.addEventListener("click", () => { const id = b.dataset.nfRd; pmine({ rd: { [id]: readMap()[id] ? DEL : 1 } }); draw(); }));
    $$("[data-nf-go]", dlg).forEach(a => a.addEventListener("click", () => { const id = a.dataset.nfGo; if (!readMap()[id]) pmine({ rd: { [id]: 1 } }); dlg.close(); }));
  };
  draw();
  dlg.showModal();
}
/* Hộp tin mới: bật lên khi mở trang mà có thông báo hoặc bài bảng tin mới kể từ lần đóng trước */
function openPopup(items) {
  const dlg = $("#dlg"); if (dlg.open) return;
  dlg.innerHTML = '<div class="dlg-body"><div class="dlg-h"><h3>Tin mới của lớp</h3><button type="button" class="x big" id="pp-x" aria-label="Đóng">' + ICON.x + "</button></div>"
    + '<div class="notices">' + items.map(it => {
      const imgs = Array.isArray(it.src.imgs) ? it.src.imgs.filter(v => AV_OK.test(v)) : [];
      return '<div class="notice"><span class="ni">' + it.ic + "</span><div><p>" + linkify(it.t) + "</p>"
        + (imgs.length ? '<a href="' + esc(it.href) + '" class="pp-img" data-pp-go><img src="' + imgs[0] + '" alt="Ảnh trong tin">' + (imgs.length > 1 ? "<span>+" + (imgs.length - 1) + " ảnh</span>" : "") + "</a>" : "")
        + "<time>" + esc(it.k + " · " + it.who + " · " + relTime(it.at)) + "</time></div></div>";
    }).join("") + "</div>"
    + '<div class="row"><button type="button" class="primary" id="pp-read">Đã đọc</button><button type="button" id="pp-close">Đóng, đọc sau</button></div>'
    + '<p class="sub" style="margin:0">Hộp này chỉ bật lên 1 lần. Xem lại ở chuông thông báo.</p></div>';
  dlg.showModal();
  $("#pp-x").addEventListener("click", () => dlg.close());
  $("#pp-close").addEventListener("click", () => dlg.close());
  $("#pp-read").addEventListener("click", () => { const p = {}; items.forEach(x => (p[x.id] = 1)); pmine({ rd: p }); dlg.close(); });
  $$("[data-pp-go]", dlg).forEach(a => a.addEventListener("click", () => dlg.close()));
  $("#pp-read").focus();
  dlg.addEventListener("close", () => { const t = Date.now(); store.set("khdl-pop", t); pmine({ pop: t }); }, { once: true });
}
function maybePopup() {
  if (popupDone || !DB.loaded || !DB.profLoaded || !DB.newsLoaded || isEditing()) return;
  popupDone = true;
  const base = popBase(), items = notifItems().filter(x => x.pop && x.at > base).slice(0, 8);
  if (items.length) openPopup(items);
}

/* ---------- bảng tin ---------- */
/* Thành viên tự đăng thông báo của trường, quy chế, mẫu đơn, ảnh chụp văn bản. Ảnh nén lại và lưu trong bài.
   File PDF, Word thì tải lên Drive rồi dán link: Firebase miễn phí không còn chỗ lưu file. */
function feedItems() {
  const ns = allNotices().map(n => ({ id: n.id, admin: true, own: n.own, t: n.text || "", at: n.at || 0, by: n.h }));
  const pin = x => STATE.pins[pinKey(x)] || 0;
  /* Tin ghim lên đầu (ghim sau nằm trên), còn lại mới nhất ở trên */
  return ns.concat(NEWS).sort((a, b) => (pin(b) - pin(a)) || b.at - a.at);
}
const pinKey = x => (x.admin ? "n_" : "b_") + x.id;
const newsImgs = x => Array.isArray(x.imgs) ? x.imgs.filter(v => AV_OK.test(v)) : [];
function newsCard(x) {
  const canEdit = !x.admin && (x.h === me() || isAdmin());
  const imgs = newsImgs(x), links = Array.isArray(x.links) ? x.links.filter(l => l && safeUrl(l.u)) : [];
  const unread = isNewsUnread(x), recent = x.at > Date.now() - 30 * 864e5 && !newsMine(x);
  const pinned = !!STATE.pins[pinKey(x)];
  return '<article class="news card' + (x.admin ? " official" : "") + (unread ? " unread" : "") + (pinned ? " pinned" : "") + '" id="tin-' + esc(x.id) + '">'
    + (pinned ? '<div class="pin-tag">📌 Tin ghim</div>' : "")
    + '<div class="post-h">' + (x.admin && !x.own ? '<span class="av" style="--s:36px;--h:150">' + ICON.bell + "</span>" : avatarHTML(x.own || x.h, dispName(x.own || x.h), 36))
    + "<div><b>" + (x.admin && !x.own ? "Admin lớp" : esc(dispName(x.own || x.h) || "Thành viên cũ")) + "</b>" + (x.admin ? ' <span class="tag admin">Thông báo</span>' : "")
    + (unread ? ' <span class="tag chg">Mới</span>' : "")
    + '<div class="muted small">' + relTime(x.at) + (C[x.c] ? ' · <a href="#mon-' + x.c + '">' + esc(C[x.c].n) + "</a>" : "") + "</div></div></div>"
    + (x.t ? '<p class="post-t">' + linkify(x.t) + "</p>" : "")
    + (imgs.length ? '<div class="news-imgs n' + Math.min(imgs.length, 4) + '">' + imgs.map((v, i) => '<button type="button" class="news-img" data-news-img="' + esc(x.id) + "|" + i + '" aria-label="Phóng to ảnh ' + (i + 1) + '"><img src="' + v + '" alt="" loading="lazy"></button>').join("") + "</div>" : "")
    + (links.length ? '<div class="news-links">' + links.map(l => '<a class="btn sm" href="' + esc(safeUrl(l.u)) + '" target="_blank" rel="noopener">📎 ' + esc(l.t || "Mở link") + "</a>").join("") + "</div>" : "")
    + (recent ? '<div class="acts"><button type="button" class="link-btn" data-news-rd="' + esc(pinKey(x)) + '">' + (unread ? "✓ Đánh dấu đã đọc" : "Đánh dấu chưa đọc") + "</button></div>" : "")
    + (canEdit ? '<div class="acts"><button type="button" class="link-btn" data-news-edit="' + esc(x.id) + '">Sửa</button><button type="button" class="link-btn danger" data-news-del="' + esc(x.id) + '">Xóa</button></div>' : "")
    + (x.admin && canDelNotice(x.own) ? '<div class="acts"><button type="button" class="link-btn danger" data-del-notice="' + esc(x.id) + '">Xóa thông báo</button></div>' : "")
    + (session.realAdmin ? '<div class="acts"><button type="button" class="link-btn" data-pin="' + esc(pinKey(x)) + '">' + (pinned ? "Bỏ ghim" : "📌 Ghim lên đầu") + "</button></div>" : "")
    + "</article>";
}
/* Bảng tin tự đánh dấu đã đọc khi rời trang (sang tab khác, F5, đóng trang), không đánh dấu ngay lúc đang xem,
   để người xem vẫn thấy tin nào mới. Bấm "Đánh dấu chưa đọc" thì tin đó không bị tự đánh dấu trong lần xem này. */
const newsSeen = new Set(), newsKeep = new Set();
const newsMine = x => (x.admin ? x.by : x.h) === me();
const isNewsUnread = x => !readMap()[pinKey(x)] && !newsMine(x) && x.at > Date.now() - 30 * 864e5;
function markNewsSeen() {
  if (!newsSeen.size) return;
  const p = {}; newsSeen.forEach(k => (p[k] = 1));
  newsSeen.clear(); newsKeep.clear(); store.del("khdl-news-seen");
  pmine({ rd: p });
}
function newsHTML() {
  const items = feedItems();
  items.forEach(x => { const k = pinKey(x); if (isNewsUnread(x) && !newsKeep.has(k)) newsSeen.add(k); });
  store.set("khdl-news-seen", Array.from(newsSeen));
  return '<div class="spread"><h2>Bảng tin</h2><button type="button" class="primary" data-news-new>+ Đăng tin</button></div>'
    + '<p class="sub">Thông báo của trường, quy chế, mẫu đơn, ảnh chụp văn bản… Ai cũng đăng được. Tin mới hiện ở chuông thông báo của cả lớp.</p>'
    + (items.length ? '<div class="feed">' + items.map(newsCard).join("") + "</div>" : '<p class="muted">Chưa có tin nào.</p>');
}
/* Ảnh bảng tin: giữ đủ nét để đọc chữ (tối đa 1600px), nén dần đến khi vừa dung lượng cho phép */
function shrinkPhoto(file, budget) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const W = img.naturalWidth, H = img.naturalHeight;
      for (const side of [1600, 1280, 1024, 800, 640, 480]) {
        const k = Math.min(1, side / Math.max(W, H));
        const cv = document.createElement("canvas"); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
        const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(img, 0, 0, cv.width, cv.height);
        for (const q of [0.82, 0.7, 0.58]) { const d = cv.toDataURL("image/jpeg", q); if (d.length <= budget) { resolve(d); return; } }
      }
      reject(new Error("too big"));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}
const NEWS_IMG_MAX = 4, NEWS_IMG_BUDGET = 215000; /* 4 ảnh × 215 KB, vừa giới hạn 1 MB mỗi bài của Firestore */
function openNewsEditor(id) {
  const old = (id && NEWS.find(n => n.id === id)) || {};
  let imgs = newsImgs(old);
  const links = (Array.isArray(old.links) ? old.links : []).concat([{}, {}, {}]).slice(0, 3);
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-news"><h3>' + (id ? "Sửa tin" : "Đăng tin cho cả lớp") + "</h3>"
    + '<label class="f" for="nw-t">Nội dung<textarea id="nw-t" rows="5" maxlength="3000" placeholder="Ví dụ: Thông báo nộp hồ sơ xét công nhận tín chỉ, hạn 30/12. Mẫu đơn ở link bên dưới.">' + esc(old.t || "") + "</textarea></label>"
    + '<label class="f" for="nw-img">Ảnh (tối đa ' + NEWS_IMG_MAX + ' ảnh, ví dụ ảnh chụp văn bản)<input type="file" id="nw-img" accept="image/*" multiple></label>'
    + '<div class="nw-prev" id="nw-prev"></div>'
    + '<fieldset class="nw-links"><legend class="eyebrow">Link file (PDF, Word… trên Google Drive), không bắt buộc</legend>'
    + links.map((l, i) => '<div class="grid-form"><input type="text" id="nw-lt' + i + '" maxlength="80" value="' + esc(l.t || "") + '" placeholder="Tên file, ví dụ: Mẫu đơn.doc" aria-label="Tên link ' + (i + 1) + '"><input type="url" id="nw-lu' + i + '" value="' + esc(l.u || "") + '" placeholder="https://drive.google.com/..." aria-label="Link ' + (i + 1) + '"></div>').join("") + "</fieldset>"
    + '<label class="f" for="nw-c">Môn liên quan<select id="nw-c"><option value="">Không</option>' + courseOptions(old.c || "", false) + "</select></label>"
    + '<p class="sub" style="margin:0">Trang không lưu được file PDF, Word (Firebase miễn phí không có chỗ chứa file). Hãy tải file lên '
    + (uploadUrl() ? '<a href="' + esc(uploadUrl()) + '" target="_blank" rel="noopener">thư mục Drive của lớp</a>' : "Google Drive") + ", mở file, bấm Chia sẻ → Sao chép đường liên kết, rồi dán link vào đây.</p>"
    + '<div class="row"><button class="primary" type="submit" id="nw-go">' + (id ? "Lưu" : "Đăng") + '</button><button type="button" id="nw-close">Hủy</button></div></form>';
  dlg.showModal();
  const drawPrev = () => {
    $("#nw-prev").innerHTML = imgs.map((v, i) => '<span class="nw-th"><img src="' + v + '" alt=""><button type="button" class="x" data-rm="' + i + '" aria-label="Bỏ ảnh ' + (i + 1) + '">×</button></span>').join("");
    $$("[data-rm]", $("#nw-prev")).forEach(b => b.addEventListener("click", () => { imgs.splice(+b.dataset.rm, 1); drawPrev(); }));
  };
  drawPrev();
  $("#nw-close").addEventListener("click", () => dlg.close());
  $("#nw-img").addEventListener("change", async e => {
    const files = Array.from(e.target.files || []);
    const room = NEWS_IMG_MAX - imgs.length;
    if (files.length > room) toast("Chỉ thêm được tối đa " + NEWS_IMG_MAX + " ảnh mỗi bài.");
    $("#nw-go").disabled = true;
    for (const f of files.slice(0, Math.max(0, room))) {
      try { imgs.push(await shrinkPhoto(f, NEWS_IMG_BUDGET)); } catch (ex) { toast("Không đọc được ảnh " + f.name); }
    }
    $("#nw-go").disabled = false; e.target.value = ""; drawPrev();
  });
  $("#f-news").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#nw-t").value.trim().slice(0, 3000), ls = [];
    for (let i = 0; i < 3; i++) {
      const u = $("#nw-lu" + i).value.trim(), lt = $("#nw-lt" + i).value.trim().slice(0, 80);
      if (!u) continue;
      if (!safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
      ls.push({ t: lt, u: safeUrl(u) });
    }
    if (!t && !imgs.length && !ls.length) { toast("Nhập nội dung, thêm ảnh hoặc link."); return; }
    const data = { h: old.h || me(), t, imgs, links: ls, c: $("#nw-c").value, at: old.at || Date.now() };
    if (id) data.ed = Date.now();
    dlg.close();
    colWrite("news", id || uid(), data, id ? "Đã sửa" : "Đã đăng. Cả lớp sẽ thấy ở chuông thông báo.");
  });
}

/* ---------- chat ---------- */
let chatDraft = "", crTimer = null, chEdit = "", chKeep = "";
/* Chỉ sửa được tin của mình. Tin của admin thì phải đăng nhập admin thật (firestore.rules cũng chặn) */
const canEditChat = m => m.h === me() && (m.h !== ADMIN_HASH || session.realAdmin);
function setChatEdit(id) {
  const ta = $("#ch-t"), m = id && CHAT.find(x => x.id === id && canEditChat(x)); if (!ta) return;
  if (m) { if (!chEdit) chKeep = ta.value; chEdit = id; ta.value = m.t; } else { if (chEdit) ta.value = chKeep; chEdit = ""; chKeep = ""; }
  chatDraft = ta.value; drawChatEdit(); ta.dispatchEvent(new Event("input")); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
}
function drawChatEdit() {
  $("#ch-ed").hidden = !chEdit; $("#f-chat .primary").textContent = chEdit ? "Lưu" : "Gửi";
  $$("#chat-list .ch").forEach(x => x.classList.toggle("editing", !!chEdit && x.dataset.id === chEdit));
}
const chatReadAt = () => Math.max(P(me()).cr || 0, store.get("khdl-cr", 0));
const unreadChat = () => { const r = chatReadAt(); return CHAT.filter(m => m.h !== me() && m.at > r).length; };
function chatListHTML() {
  if (!CHAT.length) return '<p class="muted chat-empty">Chưa có tin nhắn nào. Gửi lời chào cả lớp đi!</p>';
  let out = "", lastDay = "", prev = null;
  CHAT.forEach(m => {
    const d = new Date(m.at), day = ymd(d);
    if (day !== lastDay) { out += '<div class="ch-day"><span>' + dayLabel(d) + "</span></div>"; lastDay = day; prev = null; }
    const mine = m.h === me(), cont = prev && prev.h === m.h && m.at - prev.at < 5 * 60e3;
    out += '<div data-id="' + esc(m.id) + '" class="ch' + (mine ? " mine" : "") + (cont ? " cont" : "") + '">'
      + (mine ? "" : '<span class="ch-av">' + (cont ? "" : avatarHTML(m.h, dispName(m.h), 30)) + "</span>")
      + '<div class="ch-b">' + (cont || mine ? "" : '<div class="ch-n">' + esc(dispName(m.h) || "Thành viên cũ") + "</div>")
      + '<div class="ch-t">' + linkify(m.t) + "</div>"
      + '<div class="ch-m">' + hm(d) + (m.ed ? " · đã sửa" : "") + (canEditChat(m) ? ' · <button type="button" class="link-btn ch-del" data-ch-edit="' + esc(m.id) + '">Sửa</button>' : "") + (mine || isAdmin() ? ' · <button type="button" class="link-btn ch-del" data-ch-del="' + esc(m.id) + '">Xóa</button>' : "") + "</div></div></div>";
    prev = m;
  });
  return out;
}
function chatHTML() {
  const touch = window.matchMedia && matchMedia("(pointer:coarse)").matches;
  return '<div class="spread"><h2>Chat của lớp</h2><span class="muted small">Hiện 80 tin gần nhất</span></div>'
    + '<div class="chat card"><div class="chat-list" id="chat-list" aria-live="polite"></div>'
    + '<div class="ch-ed small" id="ch-ed" hidden><span>✏️ Đang sửa tin nhắn</span> <button type="button" class="link-btn" id="ch-ed-x">Hủy</button></div>'
    + '<form id="f-chat" class="chat-in"><textarea id="ch-t" rows="1" maxlength="1000" placeholder="Nhắn cho cả lớp…" aria-label="Tin nhắn">' + esc(chatDraft) + '</textarea><button class="primary" type="submit">Gửi</button></form></div>'
    + '<p class="sub">' + (touch ? "" : "Enter để gửi, Shift + Enter để xuống dòng. ") + "Ảnh và file thì đăng ở Bảng tin để không bị trôi.</p>";
}
/* Đổ tin nhắn vào khung chat mà không vẽ lại cả trang, để đang gõ không bị mất chữ */
function fillChat(first) {
  const list = $("#chat-list"); if (!list) return;
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
  list.innerHTML = chatListHTML();
  $$("[data-ch-del]", list).forEach(b => b.addEventListener("click", () => { if (confirm("Xóa tin nhắn này?")) colWrite("chat", b.dataset.chDel, null); }));
  $$("[data-ch-edit]", list).forEach(b => b.addEventListener("click", () => setChatEdit(b.dataset.chEdit)));
  /* Tin đang sửa vừa bị xóa, hoặc vừa đổi người dùng */
  if (chEdit && !CHAT.some(x => x.id === chEdit && canEditChat(x))) setChatEdit(""); else drawChatEdit();
  if (first || near) list.scrollTop = list.scrollHeight;
  markChatRead();
}
function markChatRead() {
  if (document.visibilityState !== "visible" || currentTab() !== "chat" || !CHAT.length) return;
  const last = CHAT[CHAT.length - 1].at;
  if (last <= chatReadAt()) return;
  store.set("khdl-cr", last);
  const b = $('.subtabs a[href="#chat"] .tb'); if (b) b.remove();
  /* Ghi vào hồ sơ thưa thôi (mỗi 10 giây) cho đỡ tốn lượt ghi */
  if (!crTimer) crTimer = setTimeout(() => { crTimer = null; pmine({ cr: store.get("khdl-cr", 0) }); }, 10000);
}
function chatChanged() {
  if (session.user && currentTab() === "chat" && $("#chat-list")) fillChat(false);
  else renderSoon();
}
function sendChat() {
  const ta = $("#ch-t"); if (!ta) return;
  const t = ta.value.trim().slice(0, 1000);
  if (!t) return;
  if (chEdit) {
    const id = chEdit, old = CHAT.find(x => x.id === id); setChatEdit("");
    if (old && old.t !== t) colWrite("chat", id, { t, ed: Date.now() }, "Đã sửa").then(ok => { if (!ok && $("#ch-t") && !$("#ch-t").value) { setChatEdit(id); if (chEdit) { $("#ch-t").value = chatDraft = t; } } });
    return;
  }
  ta.value = ""; chatDraft = ""; ta.style.height = "";
  colWrite("chat", uid(), { h: me(), t, at: Date.now() }).then(ok => { if (!ok) { ta.value = t; } });
  const list = $("#chat-list"); if (list) list.scrollTop = list.scrollHeight;
}

/* ---------- agenda (2 weekends) ---------- */
function weekendStart(today) {
  const dow = today.getDay(); // 0 CN .. 6 T7
  if (dow === 5) return today;
  if (dow === 6) return addD(today, -1);
  if (dow === 0) return addD(today, -2);
  return addD(today, 5 - dow);
}
function sessCard(s, next) {
  const isNext = next && next.key === s.key;
  /* Thành viên cũng sửa được buổi sắp tới (đổi online, nghỉ, giờ bắt đầu, phòng, ghi chú lời cô dặn) */
  const edit = s.c && (isAdmin() || !s.past) ? '<button type="button" class="link-btn" data-edit="' + s.key + '">Sửa</button>' : "";
  const on = onlineHTML(s, false);
  const mat = s.c ? '<a href="#tai-lieu" data-goto-mat="' + s.c + '">Tài liệu</a>' : "";
  const name = s.c ? '<a class="sn-a" href="#mon-' + s.c + '">' + esc(C[s.c].n) + "</a>" : esc(s.hol);
  return '<div class="sess ' + s.mode + (s.c ? "" : " holi") + (s.past ? " done" : "") + (isNext ? " is-next" : "") + '" style="--h:' + (s.c ? C[s.c].h : 45) + '">'
    + '<div class="st"><span>' + s.slot.day + " " + fmtShort(s.at) + " · " + s.slot.part + " " + s.time + "</span>"
    + (s.done ? doneTag : '<span class="tag ' + MODE_TAG[s.mode] + '">' + MODE_LABEL[s.mode] + "</span>")
    + (s.changed && !s.past ? '<span class="tag chg">' + (s.extra ? "Học bù" : "Đã đổi") + "</span>" : "") + "</div>"
    + '<div class="sn">' + name + "</div>"
    + (s.mode === "off" && !s.past ? '<div class="st">' + whereHTML(s) + "</div>" : "")
    + (s.note && !s.past ? '<div class="note">' + esc(s.note) + "</div>" : "")
    + (s.by && !s.past ? '<div class="small muted">Cập nhật bởi ' + esc(dispName(s.by)) + "</div>" : "")
    + (featOn("duty") && s.mode === "off" && !s.past && dutyOf(ymd(s.at)).length ? '<div class="small muted">🧹 Trực nhật: ' + dutyOf(ymd(s.at)).map(h => esc(dispName(h))).join(", ") + "</div>" : "")
    + attHTML(s)
    + notesLineHTML(s) + sumLineHTML(s)
    + ((on || mat || edit) ? '<div class="acts">' + on + mat + edit + "</div>" : "") + "</div>";
}
function upcomingHTML() {
  const now = Date.now();
  const evs = eventsSorted(e => e.due >= now && e.due - now <= 21 * 864e5);
  const exams = examBandsSoon(45);
  if (!evs.length && !exams.length) return "";
  return '<div class="spread"><h3>Sắp đến hạn</h3><a href="#han-nop">Xem tất cả lịch thi và hạn nộp</a></div>'
    + exams.map(examBandHTML).join("") + '<div class="evs">' + evs.map(evItem).join("") + "</div>";
}
/* Thông báo, bình chọn, rủ nhau đã nằm ở chuông. Ở đây chỉ còn nhắc sinh nhật (nếu admin bật). */
function socialStripHTML() {
  const bd = birthdaysSoon(), t0 = ymd(new Date()), t1 = ymd(addD(new Date(), 7));
  const du = featOn("duty") ? dutyDays().filter(d => d >= t0 && d <= t1 && dutyOf(d).includes(me())).sort() : [];
  return lendStripHTML() + (du.length ? '<div class="strip"><span>🧹 Bạn trực nhật ' + du.map(dayName).join(", ") + '.</span> <a href="#truc-nhat">Xem</a></div>' : "") + (bd.length ? '<div class="strip bday">🎂 ' + bd.map(x => "<b>" + esc(dispName(x.h)) + "</b> " + (x.days === 0 ? "hôm nay" : x.days === 1 ? "ngày mai" : DOW[x.d.getDay()].toLowerCase() + " " + fmtShort(x.d))).join(", ") + "</div>" : "");
}
function agendaHTML(list, next) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const w1 = weekendStart(today);
  const bands = allBands();
  const weeks = [w1, addD(w1, 7)].map((fri, idx) => {
    const sun = addD(fri, 2);
    return { fri, sun, idx, ss: list.filter(s => s.row.fri === ymd(fri)),
      band: bands.find(b => b.from <= ymd(sun) && b.to >= ymd(fri)) };
  });
  /* Hai cột chung một bộ hàng theo buổi (tối T6, sáng T7…) để cùng buổi luôn nằm ngang nhau */
  const slots = Array.from(new Set(weeks.flatMap(w => w.ss.map(s => s.i)))).sort((a, b) => SLOTS[a].d * 24 + SLOTS[a].sh - SLOTS[b].d * 24 - SLOTS[b].sh);
  const rowsN = Math.max(slots.length, 1);
  const cols = weeks.map(w => {
    const allOff = w.ss.length && w.ss.every(s => !isClass(s));
    const inWeek = w.ss.length && w.ss[0].at < w.fri; /* có buổi học bù từ thứ 2 đến thứ 5 */
    const head = '<div class="wh"><h3>' + (inWeek ? "Tuần " : "Cuối tuần ") + (w.idx === 0 ? "này" : "sau") + "<small>" + fmtShort(inWeek ? w.ss[0].at : w.fri) + " – " + fmt(w.sun) + "</small></h3>"
      + (allOff ? '<div class="band-card hol">Cả cuối tuần không có buổi học trên lớp</div>' : "") + "</div>";
    let body;
    if (!w.ss.length) {
      const inner = w.band ? '<div class="band-card ' + w.band.kind + '">' + esc(w.band.text) + "</div>" : '<div class="empty-week">Không có lịch học.</div>';
      body = '<div class="wfill" style="grid-row:span ' + rowsN + '">' + inner + "</div>";
    } else {
      body = slots.map(i => {
        const s = w.ss.find(x => x.i === i);
        return s ? sessCard(s, next) : '<div class="sess-ph">' + SLOTS[i].day + " · " + SLOTS[i].part + ": không có buổi</div>";
      }).join("");
    }
    return '<div class="week" style="--n:' + (rowsN + 1) + '">' + head + body + "</div>";
  }).join("");
  const later = next && next.at >= addD(weeks[1].fri, 3)
    ? '<p class="sub">Buổi học kế tiếp sau 2 tuần này: <b>' + esc(C[next.c].n) + "</b>, " + next.slot.day.toLowerCase() + " " + fmt(next.at) + ".</p>" : "";
  return '<h2>Lịch 2 tuần tới</h2>' + socialStripHTML() + upcomingHTML() + '<div class="weeks">' + cols + "</div>" + later;
}

/* ---------- semester ---------- */
function semHTML(sem, next) {
  const cur = currentSemId();
  let html = '<nav class="seg" aria-label="Chọn học kỳ">' + SEM.map(s => '<a href="#' + s.id + '"' + (s.id === sem.id ? ' aria-current="page"' : "") + ">" + s.k.replace("Học kỳ ", "HK") + (s.id === cur ? " · đang học" : "") + "</a>").join("") + "</nav>";
  html += '<div class="spread"><div><h2>' + sem.k + ' <span class="tag ' + sem.status + '">' + (sem.status === "off" ? "Chính thức" : "Dự kiến") + "</span></h2>"
    + '<div class="sub">' + sem.range + "</div></div></div>";
  if (isAdmin()) html += '<p class="sub">Admin: bấm vào một ô để đổi online, nghỉ, giờ bắt đầu hoặc ghi chú. Bấm ô trống để thêm buổi học bù.</p>';
  if (sem.milestones) html += timelineHTML(sem);
  if (sem.elective) html += pickerHTML();
  const rows = semRows(sem);
  if (rows.length) html += legendHTML(sem, rows) + tableHTML(sem, rows, next);
  return html;
}
function legendHTML(sem, rows) {
  const keys = sem.elective ? ordered() : sem.courses.slice();
  const ss = [];
  rows.forEach(r => { if (r.type === "week") for (let i = 0; i < SLOTS.length; i++) { const s = cellAt(r, i); if (s && s.c) ss.push(s); } });
  ss.forEach(s => { if (!keys.includes(s.c)) keys.push(s.c); });
  const tcOf = k => { const i = ordered().indexOf(k); return sem.elective && i >= 0 ? "TC" + (i + 1) + " · " : ""; };
  return '<div class="legend">' + keys.map(k => {
    const c = C[k];
    const mine = ss.filter(s => s.c === k);
    const cls = mine.filter(isClass), n = cls.length, o = mine.filter(s => s.mode === "on").length;
    const d = cls.filter(s => s.done).length;
    const finished = n > 0 && d === n;
    const meta = [c.gv || (sem.status === "off" ? "" : "Giảng viên: chờ thông báo"), (d && !finished ? "đã học " + d + "/" : "") + n + " buổi" + (o ? " (" + o + " online)" : ""), TC(k) + " TC", "Độ khó " + STARS(c.dif)].filter(Boolean).join(" · ");
    return '<div class="lg' + (finished ? " done" : "") + '" style="--h:' + c.h + '"><span class="dot"></span><span class="n">' + tcOf(k) + '<a href="#mon-' + k + '">' + esc(c.n) + "</a>" + (finished ? ' <span class="tag done">✓ Đã học xong</span>' : "") + '</span><span class="m">' + esc(meta) + (c.desc ? "<br>" + esc(c.desc) : "")
      + '<span class="lg-links"><a href="#tai-lieu" data-goto-mat="' + k + '">Tài liệu</a>' + courseOnlineHTML(k) + "</span></span></div>";
  }).join("") + "</div>";
}
/* Buổi học bù ngoài 6 cột cuối tuần: một hàng riêng ngay dưới tuần đó */
function weekdayRow(r, admin) {
  const ss = SLOTS.map((_, i) => i < 6 ? null : cellAt(r, i)).filter(s => s && s.c).sort((a, b) => a.at - b.at);
  return ss.length ? '<tr><td class="date">Học bù<br>trong tuần</td><td colspan="6" class="wkd">' + ss.map(s => '<div class="' + (s.past ? "muted" : "") + '"><b>' + s.slot.day + " " + fmtShort(s.at) + "</b> · " + s.slot.part + " " + s.time + ' · <a href="#mon-' + s.c + '">' + esc(C[s.c].n) + "</a> · " + esc(whereText(s)) + (s.note ? " · " + esc(s.note) : "")
    + (admin ? ' <button type="button" class="link-btn" data-edit="' + s.key + '">Sửa</button>' : "") + "</div>").join("") + "</td></tr>" : "";
}
function tableHTML(sem, rows, next) {
  const head = "<thead><tr><th>Từ ngày đến ngày</th>" + SLOTS.slice(0, 6).map(s => "<th>" + s.day + " · " + s.part + "<small>" + s.time + "</small></th>").join("") + "</tr></thead>";
  const admin = isAdmin();
  const body = rows.map(r => {
    if (r.type === "band") return '<tr><td class="date">' + fmt(pd(r.from)) + " –<br>" + fmt(pd(r.to)) + '</td><td colspan="6" class="band ' + r.kind + '">' + esc(r.text) + (r.sub ? "<small>" + esc(r.sub) + "</small>" : "") + "</td></tr>";
    const fri = pd(r.fri);
    const isNow = next && next.row.fri === r.fri;
    const tds = [0, 1, 2, 3, 4, 5].map(i => {
      const s = cellAt(r, i);
      const key = keyOf(r.fri, i);
      const ed = admin ? ' tabindex="0" data-edit="' + key + '"' : "";
      const edc = admin ? " editable" : "";
      if (!s) {
        const base = norm(r.cells[i]);
        if (base && /^TC\d$/.test(base.c)) return '<td class="empty' + edc + '"' + ed + '><span class="cm">' + base.c + ": chưa chọn môn</span></td>";
        return '<td class="empty' + edc + '"' + ed + "></td>";
      }
      if (s.hol && !s.c) return '<td class="hol">' + esc(s.hol) + "</td>"; /* nghỉ lễ: không cho sửa */
      const co = C[s.c];
      const isNext = next && next.key === key;
      const tags = s.done ? doneTag
        : (s.mode !== "off" ? '<span class="tag ' + MODE_TAG[s.mode] + '">' + MODE_LABEL[s.mode] + "</span> " : "") + (s.changed && !s.past ? '<span class="tag chg">Đã đổi</span>' : "");
      return '<td class="cell ' + (s.mode === "cancel" || s.mode === "self" ? s.mode : "") + (s.past ? " done" : "") + (isNext ? " next-slot" : "") + edc + '" style="--h:' + co.h + '"' + ed + ">"
        + '<div class="cn">' + esc(co.n) + "</div>"
        + (s.tc ? '<div class="cm">' + s.tc + "</div>" : "")
        + (tags ? '<div class="cm">' + tags + "</div>" : "")
        + (s.gio && !s.past ? '<div class="cm"><b>Bắt đầu ' + s.gio + "</b></div>" : "")
        + (s.mode === "off" && s.room && !s.past ? '<div class="cm">' + esc(s.room) + "</div>" : "")
        + (s.note && !s.past ? '<div class="cm">' + esc(s.note) + "</div>" : "") + "</td>";
    }).join("");
    return "<tr" + (isNow ? ' class="is-now"' : "") + '><td class="date">' + fmt(fri) + " –<br>" + fmt(addD(fri, 2)) + (r.extra ? '<br><span class="tag chg">Học bù</span>' : "") + "</td>" + tds + "</tr>" + weekdayRow(r, admin);
  }).join("");
  return '<div class="tablebox"><table>' + head + "<tbody>" + body + "</tbody></table></div>";
}
function timelineHTML(sem) {
  return '<ol class="timeline">' + sem.milestones.map(m => "<li" + (m.blk ? ' class="blk" style="--h:' + m.h + '"' : "") + '><span class="when">' + esc(m.when) + '</span><span><div class="what">' + esc(m.what) + "</div>" + (m.why ? '<div class="why">' + esc(m.why) + "</div>" : "") + "</span></li>").join("") + "</ol>";
}
function pickerHTML() {
  const ord = ordered();
  const same = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  const active = PRESETS.find(p => same(p.ks, picks));
  const ev = electiveVotes();
  const voters = new Set(); Object.values(ev).forEach(l => l.forEach(h => voters.add(h)));
  const rank = ELECTIVES.map(e => e[0]).filter(k => ev[k]).sort((a, b) => ev[b].length - ev[a].length || C[a].rank - C[b].rank);
  const shared = picks.length > 0;
  const top = rank.length ? '<div class="card vote-top"><h3>Lớp đang chọn (' + voters.size + "/" + allMembers().length + " người đã chọn)</h3>"
    + '<p class="sub" style="margin:0">Môn nhiều người chọn nhất ở trên. 5 môn đầu là bộ lớp đang nghiêng về.</p>'
    + '<ol class="vt">' + rank.map((k, i) => '<li class="' + (i < 5 ? "in" : "") + '" style="--h:' + C[k].h + '"><span class="vt-n">' + esc(C[k].n) + '</span><span class="vt-bar"><span style="width:' + Math.round(100 * ev[k].length / Math.max(1, voters.size)) + '%"></span></span><span class="vt-c">' + ev[k].length + "</span>"
      + '<span class="vt-p">' + ev[k].map(h => esc(dispName(h))).join(", ") + "</span></li>").join("") + "</ol></div>" : "";
  return top + '<div class="picker card"><div class="spread"><h3>Chọn 5 môn tự chọn của bạn (15 TC)</h3><span class="count' + (picks.length === 5 ? " full" : "") + '">Đã chọn ' + picks.length + "/5</span></div>"
    + (shared ? '<p class="sub" style="margin:0">Lựa chọn của bạn được chia sẻ với lớp, hiện ở bảng "Lớp đang chọn".</p>'
      : '<p class="preset-why">Bạn chưa chọn môn nào. Tích các môn bên dưới, hoặc bấm một bộ gợi ý để chọn nhanh rồi sửa lại.</p>')
    + '<div class="presets"><span class="muted" style="font-size:.82rem">Bộ gợi ý:</span>' + PRESETS.map(p => '<button type="button" class="preset" id="pr-' + p.id + '" data-p="' + p.id + '" aria-pressed="' + same(p.ks, picks) + '">' + esc(p.n) + "</button>").join("")
    + '<button type="button" class="preset" id="pr-clear" data-p="">Bỏ chọn hết</button></div>'
    + (active ? '<p class="preset-why"><b>' + esc(active.n) + ":</b> " + esc(active.why) + "</p>" : "")
    + '<p class="sub" style="margin:0">Các môn xếp theo thứ tự nên học. Trang tự xếp các môn bạn chọn vào ô TC1 đến TC5 theo thứ tự này.</p>'
    + '<div class="opts">' + ELECTIVES.map(([k, n, g, dif, h, why]) => {
      const idx = ord.indexOf(k), chk = idx >= 0, dis = !chk && picks.length >= 5;
      const who = ev[k] || [];
      return '<label class="opt" style="--h:' + h + '" for="el-' + k + '"><input type="checkbox" id="el-' + k + '" data-k="' + k + '"' + (chk ? " checked" : "") + (dis ? " disabled" : "") + '><span><span class="rank">' + C[k].rank + ".</span> " + esc(n) + (chk ? '<span class="slot">TC' + (idx + 1) + "</span>" : "") + '<br><span class="grp">' + g + " · " + STARS(dif) + '</span><br><span class="grp">' + esc(why) + "</span>"
        + (who.length ? '<span class="who-pick">' + who.length + " người chọn: " + who.map(x => esc(dispName(x))).join(", ") + "</span>" : "") + "</span></label>";
    }).join("") + "</div></div>";
}

/* ---------- materials ---------- */
function materialsHTML() {
  const admin = isAdmin();
  let html = '<h2>Môn học & tài liệu</h2>';
  const up = uploadUrl();
  html += '<p class="sub">Bấm vào tên môn để xem trang riêng của môn: buổi học, lịch thi, hạn nộp, tài liệu, đề cũ và kinh nghiệm. Ai cũng thêm được tài liệu ở cuối mỗi thẻ, bấm ✎ để sửa tài liệu mình đã thêm.</p>'
    + '<div class="up-box"><span class="small"><b>Nên tải file lên thư mục Drive chung của lớp</b> rồi dán link, để tài liệu nằm một chỗ, dễ quản lý. Nếu dán link Drive của riêng bạn, nhớ bấm Chia sẻ → "Bất kỳ ai có đường liên kết" để cả lớp mở được.</span>'
    + (up ? '<a class="btn sm primary" href="' + esc(up) + '" target="_blank" rel="noopener">Mở thư mục Drive của lớp</a>' : "") + "</div>";
  const matKeys = allMats().map(m => m.c);
  SEM.forEach(sem => {
    const keys = semCourses(sem);
    const extra = sem.elective ? matKeys.concat(Object.keys(STATE.clinks)).filter((k, i, a) => a.indexOf(k) === i && C[k] && C[k].grp && !keys.includes(k)) : [];
    const all = keys.concat(extra);
    if (!all.length) return;
    html += "<h3>" + sem.k + (sem.elective ? ' <span class="muted" style="font-weight:400;font-size:.85rem">(các môn tự chọn bạn đã tích)</span>' : "") + '</h3><div class="mats">' + all.map(k => matCard(k, admin)).join("") + "</div>";
  });
  return html;
}
function matListHTML(items) {
  if (!items.length) return "";
  return "<ul>" + items.map(it => {
    const ref = esc(it.c) + "|" + esc(it.own) + "|" + esc(it.id);
    return "<li><span><a href=\"" + esc(safeUrl(it.u)) + '" target="_blank" rel="noopener">' + esc(it.t || it.u) + "</a>"
      + "<small>" + [it.own ? "Thêm bởi " + esc(dispName(it.own)) : "", it.at ? fmt(new Date(it.at)) : ""].filter(Boolean).join(" · ") + "</small></span>"
      + (canManage(it.own) ? '<span class="row" style="gap:2px;flex-wrap:nowrap"><button type="button" class="x" data-edit-mat="' + ref + '" aria-label="Sửa tài liệu">' + ICON.pen + '</button><button type="button" class="x" data-del-mat="' + ref + '" aria-label="Xóa tài liệu">×</button></span>' : "") + "</li>";
  }).join("") + "</ul>";
}
const saveMat = (c, own, id, item, msg) => saveItem("mats", oldMatIds(), own, id, item, msg);
function notesCount(k) {
  let n = 0;
  activeProfiles().forEach(([h, p]) => { for (const id in (p.notes || {})) { const x = p.notes[id]; if (x && x.c === k && safeUrl(x.u)) n++; } });
  return n;
}
function matCard(k, admin, inCourse) {
  const items = allMats(k);
  const L = courseLink(k), drive = safeUrl(L.drive), nn = inCourse ? 0 : notesCount(k);
  return '<div class="mat" id="mat-' + k + '" tabindex="-1" style="--h:' + C[k].h + '"><a class="mat-t" href="#mon-' + k + '">' + esc(C[k].n) + "</a>"
    + '<div class="mat-links">' + (drive ? '<a href="' + esc(drive) + '" target="_blank" rel="noopener">Thư mục Drive</a>' : "") + courseOnlineHTML(k)
    + (nn ? '<a href="#mon-' + k + '">📷 ' + nn + " link ảnh slide, ghi chép</a>" : "") + "</div>"
    + (items.length ? matListHTML(items) : !drive ? '<span class="muted" style="font-size:.85rem">Chưa có tài liệu.</span>' : "")
    + '<form class="add" data-add-mat="' + k + '"><input type="text" id="mt-' + k + '" placeholder="Tên tài liệu" aria-label="Tên tài liệu"><input type="url" id="mu-' + k + '" placeholder="Link https://..." aria-label="Link tài liệu" required><button type="submit">Thêm</button></form>'
    + (admin ? '<details class="mat-admin"><summary>Link thư mục Drive và link học online của môn</summary><form class="panel" data-clink="' + k + '">'
      + '<label class="f" for="cd-' + k + '">Thư mục Google Drive của môn<input type="url" id="cd-' + k + '" value="' + esc(L.drive || "") + '" placeholder="https://drive.google.com/drive/folders/..."></label>'
      + '<label class="f" for="cm-' + k + '">Link học online (Google Meet, Zoom…) dùng cho mọi buổi online<input type="url" id="cm-' + k + '" value="' + esc(L.meet || "") + '" placeholder="https://meet.google.com/..."></label>'
      + '<div><button type="submit" class="primary">Lưu</button></div></form></details>' : "")
    + "</div>";
}
function openMatEditor(k, own, id) {
  const it = allMats(k).find(x => x.id === id && x.own === own); if (!it) return;
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-medit"><div><div class="eyebrow">' + esc(C[k].n) + "</div><h3>Sửa tài liệu</h3></div>"
    + '<label class="f" for="me-t">Tên hiển thị<input type="text" id="me-t" value="' + esc(it.t || "") + '"></label>'
    + '<label class="f" for="me-u">Link<input type="url" id="me-u" value="' + esc(it.u || "") + '" required></label>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="me-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#me-close").addEventListener("click", () => dlg.close());
  $("#f-medit").addEventListener("submit", e => {
    e.preventDefault();
    const u = safeUrl($("#me-u").value), t = $("#me-t").value.trim();
    if (!u) { toast("Link phải bắt đầu bằng https://"); return; }
    dlg.close();
    saveMat(k, own, id, { t: t || u, u }, "Đã sửa tài liệu");
  });
}

/* ---------- course page ---------- */
const TIPK = { de: "Đề cũ", tip: "Kinh nghiệm", cham: "Cách chấm điểm" };
/* Nhãn nút theo nơi để code: Colab, GitHub, Kaggle… */
function codeHost(u) {
  const h = (/^https?:\/\/([^/]+)/i.exec(u) || [])[1] || "";
  return /colab/.test(h) ? "Mở Colab" : /github/.test(h) ? "Mở GitHub" : /kaggle/.test(h) ? "Mở Kaggle" : /drive|docs\.google/.test(h) ? "Mở Drive" : "Mở link";
}
function tipCard(x, admin) {
  const del = x.h === me() || admin ? '<div class="acts"><button type="button" class="link-btn danger" data-tip-del="' + esc(x.h) + "|" + esc(x.id) + '">Xóa</button></div>' : "";
  if (x.k === "code") return '<div class="tip card code"><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 24) + "<span><b>" + esc(dispName(x.h)) + '</b> <span class="muted small">' + (x.at ? fmt(new Date(x.at)) : "") + "</span></span></div>"
    + '<p class="post-t">' + linkify(x.t) + "</p>" + (safeUrl(x.u) ? '<div><a class="btn sm" href="' + esc(safeUrl(x.u)) + '" target="_blank" rel="noopener">' + codeHost(safeUrl(x.u)) + "</a></div>" : "") + del + "</div>";
  return '<div class="tip card"><div class="post-h">' + avatarHTML(x.h, dispName(x.h), 24) + '<span><b>' + esc(dispName(x.h)) + '</b> <span class="tag kind">' + esc(TIPK[x.k] || "Kinh nghiệm") + '</span> <span class="muted small">' + (x.at ? fmt(new Date(x.at)) : "") + "</span></span></div>"
    + '<p class="post-t">' + linkify(x.t) + "</p>" + (safeUrl(x.u) ? '<a class="small" href="' + esc(safeUrl(x.u)) + '" target="_blank" rel="noopener">Mở link</a>' : "") + del + "</div>";
}
function tipsOf(k) {
  const out = [];
  activeProfiles().forEach(([h, p]) => { for (const id in (p.tips || {})) { const x = p.tips[id]; if (x && x.c === k && x.t) out.push(Object.assign({ id, h }, x)); } });
  return out.sort((a, b) => (b.at || 0) - (a.at || 0));
}
function courseHTML(k, list, next) {
  const c = C[k], sem = semOfCourse(k), L = courseLink(k), admin = isAdmin();
  const ss = list.filter(s => s.c === k);
  const cls = ss.filter(isClass), done = cls.filter(s => s.done).length;
  const st = attStats(me(), k);
  const evs = eventsSorted(e => e.c === k);
  const allTips = tipsOf(k), tips = allTips.filter(x => x.k !== "code"), codes = allTips.filter(x => x.k === "code");
  const withNotes = cls.filter(s => notesOf(s.key).length || snappers(s.key).length);
  let html = '<p><a href="#tai-lieu">← Môn học</a></p>'
    + '<div class="course-h card" style="--h:' + c.h + '"><h2>' + esc(c.n) + "</h2>"
    + '<div class="sub">' + [sem.k, TC(k) + " tín chỉ", "Độ khó " + STARS(c.dif), c.gv || ""].filter(Boolean).map(esc).join(" · ") + "</div>"
    + (c.desc ? "<p>" + esc(c.desc) + "</p>" : "")
    + '<div class="row">' + (safeUrl(L.drive) ? '<a class="btn primary" href="' + esc(safeUrl(L.drive)) + '" target="_blank" rel="noopener">Thư mục Drive</a>' : "")
    + (safeUrl(L.meet) ? '<a class="btn on-btn" href="' + esc(safeUrl(L.meet)) + '" target="_blank" rel="noopener">Link học online</a>' : '<span class="muted nolink">Chưa có link online</span>') + "</div>"
    + '<div class="stats">'
    + (cls.length ? "<div><b>" + done + "/" + cls.length + "</b><span>buổi đã học</span></div>" : "")
    + (st.n ? "<div><b>" + st.a + "/" + st.n + "</b><span>buổi bạn vắng (đã điểm danh)</span></div>" : "")
    + (evs.filter(e => e.due >= Date.now()).length ? "<div><b>" + evs.filter(e => e.due >= Date.now()).length + "</b><span>hạn sắp tới</span></div>" : "")
    + (tips.length ? "<div><b>" + tips.length + "</b><span>đề cũ, kinh nghiệm</span></div>" : "")
    + (codes.length ? "<div><b>" + codes.length + "</b><span>code, notebook</span></div>" : "")
    + "</div></div>";
  html += '<h3>Lịch thi & hạn nộp</h3>' + (evs.length ? '<div class="evs">' + evs.map(evItem).join("") + "</div>" : '<p class="muted">Chưa có.</p>')
    + '<div><button type="button" data-ev-new="' + k + '">+ Thêm lịch thi hoặc hạn nộp cho môn này</button></div>';
  html += "<h3>Tài liệu</h3>" + '<div class="mats one">' + matCard(k, admin, true) + "</div>";
  /* Ảnh slide, ghi chép thêm ở thẻ buổi học cũng gom về đây theo từng buổi */
  const up = uploadUrl();
  html += '<div class="spread"><h3>Ảnh slide & ghi chép theo buổi</h3>' + (up ? '<a class="btn sm" href="' + esc(up) + '" target="_blank" rel="noopener">Thư mục Drive của lớp</a>' : "") + "</div>"
    + (withNotes.length ? '<ul class="rooms">' + withNotes.map(s => "<li><b>" + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part.toLowerCase() + ":</b> "
      + notesOf(s.key).map(n => '<a href="' + esc(safeUrl(n.u)) + '" target="_blank" rel="noopener">' + esc(n.t || "Link") + '</a> <span class="muted small">(' + esc(dispName(n.h)) + (n.at ? ", " + fmt(new Date(n.at)) : "") + ")</span>").join(", ")
      + (snappers(s.key).length ? ' <span class="muted">(chụp: ' + snappers(s.key).map(h => esc(dispName(h))).join(", ") + ")</span>" : "")
      + ' <button type="button" class="link-btn small" data-notes="' + s.key + '">Thêm</button></li>').join("") + "</ul>"
      : '<p class="muted" style="margin:0">Chưa có. Bấm "Ảnh slide, ghi chép" trên thẻ buổi học bên dưới để thêm link.</p>');
  html += '<div class="spread"><h3>Đề cũ & kinh nghiệm</h3><button type="button" data-tip-new="' + k + '">+ Chia sẻ</button></div>'
    + '<p class="sub" style="margin:0">Đề thi khóa trước, cách giảng viên chấm, mẹo học. Ai cũng thêm được.</p>'
    + (tips.length ? '<div class="tips">' + tips.map(x => tipCard(x, admin)).join("") + "</div>" : "");
  html += '<div class="spread"><h3>Code & notebook</h3><button type="button" data-code-new="' + k + '">+ Chia sẻ code</button></div>'
    + '<p class="sub" style="margin:0">Link Colab, GitHub, Kaggle của bài thực hành, bài tập. Nhớ để quyền "Bất kỳ ai có đường liên kết đều xem được".</p>'
    + (codes.length ? '<div class="tips">' + codes.map(x => tipCard(x, admin)).join("") + "</div>" : "");
  const sm = cls.filter(s => sumsOf(s.key).length), qs = allQs().filter(x => x.c === k), an = allAns();
  html += "<h3>Tóm tắt từng buổi</h3>" + (sm.length ? sm.map(s => '<details class="card bill-list"><summary>' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part.toLowerCase() + "</summary>" + sumsOf(s.key).map(x => '<div class="ans"><p class="post-t">' + linkify(x.t) + '</p><div class="small muted">' + esc(dispName(x.h)) + "</div></div>").join("") + "</details>").join("") : '<p class="muted" style="margin:0">Chưa có. Buổi nào học rồi thì có nút "Viết tóm tắt" ở thẻ buổi học bên dưới.</p>');
  html += '<div class="spread"><h3>Hỏi đáp</h3><button type="button" data-hd-ask="' + k + '||">+ Đặt câu hỏi</button></div>' + (qs.length ? '<div class="feed">' + qs.map(x => qCard(x, an)).join("") + "</div>" : '<p class="muted" style="margin:0">Chưa có câu hỏi nào.</p>');
  html += "<h3>Các buổi học</h3>" + (ss.length ? '<div class="slist">' + ss.map(s => sessCard(s, next)).join("") + "</div>" : '<p class="muted">Chưa có lịch.</p>');
  return html;
}
function openTipEditor(k, code) {
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-tip"><div><div class="eyebrow">' + esc(C[k].n) + "</div><h3>" + (code ? "Chia sẻ code, notebook" : "Chia sẻ đề cũ hoặc kinh nghiệm") + "</h3></div>"
    + (code ? '<input type="hidden" id="tp-k" value="code">' : '<label class="f" for="tp-k">Loại<select id="tp-k">' + Object.keys(TIPK).map(x => '<option value="' + x + '">' + TIPK[x] + "</option>").join("") + "</select></label>")
    + '<label class="f" for="tp-t">' + (code ? "Mô tả" : "Nội dung") + '<textarea id="tp-t" rows="' + (code ? 2 : 4) + '" maxlength="1000" placeholder="' + (code ? "Ví dụ: Bài thực hành buổi 3, hồi quy tuyến tính bằng scikit-learn" : "Ví dụ: Thầy hay hỏi phần chứng minh định lý, nên ôn kỹ chương 3.") + '" required></textarea></label>'
    + '<label class="f" for="tp-u">' + (code ? "Link Colab, GitHub, Kaggle…" : "Link (đề thi trên Drive, bài viết…) không bắt buộc") + '<input type="url" id="tp-u" placeholder="' + (code ? "https://colab.research.google.com/..." : "https://...") + '"' + (code ? " required" : "") + "></label>"
    + '<div class="row"><button class="primary" type="submit">Chia sẻ</button><button type="button" id="tp-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#tp-close").addEventListener("click", () => dlg.close());
  $("#f-tip").addEventListener("submit", e => {
    e.preventDefault();
    const t = $("#tp-t").value.trim().slice(0, 1000), u = $("#tp-u").value.trim();
    if (!t) { toast("Nhập nội dung."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    if (code && !u) { toast("Dán link Colab, GitHub hoặc Kaggle."); return; }
    dlg.close();
    pmine({ tips: { [uid()]: { c: k, k: $("#tp-k").value, t, u: safeUrl(u), at: Date.now() } } }).then(ok => ok && toast("Đã chia sẻ. Cảm ơn bạn!"));
  });
}
/* Ảnh slide, ghi chép theo buổi: thêm link (Drive, Google Photos, Zalo album…), nhận chụp slide */
function openNotes(key) {
  const s = sessionByKey(key); if (!s || !s.c) return;
  const dlg = $("#dlg"), h = me();
  const drive = safeUrl(courseLink(s.c).drive), up = uploadUrl();
  const draw = () => {
    const ns = notesOf(key), sn = snappers(key), iSnap = sn.includes(h);
    dlg.innerHTML = '<form method="dialog" id="f-notes"><div class="dlg-h"><div><div class="eyebrow">' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part + "</div><h3>Ảnh slide & ghi chép: " + esc(C[s.c].n) + '</h3></div><button type="button" class="x big" id="nt-x" aria-label="Đóng">' + ICON.x + "</button></div>"
      + '<div class="att">' + (sn.length ? "📷 " + sn.map(x => esc(dispName(x))).join(", ") + " nhận chụp slide buổi này" : '<span class="muted">Chưa ai nhận chụp slide buổi này.</span>')
      + '<button type="button" class="link-btn" id="nt-snap">' + (iSnap ? "Hủy nhận chụp" : "Mình sẽ chụp slide buổi này") + "</button></div>"
      + (ns.length ? '<ul class="note-list">' + ns.map(n => '<li><a href="' + esc(safeUrl(n.u)) + '" target="_blank" rel="noopener">' + esc(n.t || "Link") + '</a> <span class="muted small">' + esc(dispName(n.h)) + "</span>"
        + (n.h === h || isAdmin() ? ' <button type="button" class="x" data-nt-del="' + esc(n.h) + "|" + esc(n.id) + '" aria-label="Xóa">×</button>' : "") + "</li>").join("") + "</ul>" : '<p class="muted" style="margin:0">Chưa có link nào.</p>')
      + '<div class="grid-form"><label class="f" for="nt-t">Tên<input type="text" id="nt-t" maxlength="80" placeholder="Ví dụ: Ảnh slide chương 3"></label>'
      + '<label class="f" for="nt-u">Link<input type="url" id="nt-u" placeholder="https://photos.app.goo.gl/..."></label></div>'
      + '<div class="row"><button type="submit" class="primary">Thêm link</button></div>'
      + (up ? '<div class="up-box"><a class="btn sm primary" href="' + esc(up) + '" target="_blank" rel="noopener">Mở thư mục Drive của lớp để tải ảnh lên</a>'
        + '<span class="small muted">Tải ảnh vào thư mục con theo môn và ngày (ví dụ "' + esc(C[s.c].n) + " " + fmtShort(s.at).replace("/", "-") + '"), rồi chép link thư mục con dán vào ô Link ở trên.</span></div>' : "")
      + '<p class="sub" style="margin:0">Hoặc: tạo album Google Photos → Chia sẻ → Sao chép đường liên kết → dán vào đây. Ảnh gửi trong Zalo thì dễ trôi, link ở đây thì ai vắng cũng tìm lại được theo đúng buổi, và hiện ở trang của môn.'
      + (drive && drive !== up ? ' Môn này còn có <a href="' + esc(drive) + '" target="_blank" rel="noopener">thư mục Drive riêng</a>.' : "") + "</p></form>";
    $("#nt-x").addEventListener("click", () => dlg.close());
    $("#nt-snap").addEventListener("click", async () => { await pmine({ snap: { [key]: iSnap ? DEL : Date.now() } }); draw(); });
    $$("[data-nt-del]", dlg).forEach(b => b.addEventListener("click", async () => { const [o, id] = b.dataset.ntDel.split("|"); await pwrite(o, { notes: { [id]: DEL } }, "Đã xóa"); draw(); }));
    $("#f-notes").addEventListener("submit", async e => {
      e.preventDefault();
      const u = safeUrl($("#nt-u").value), t = $("#nt-t").value.trim().slice(0, 80);
      if (!u) { toast("Dán link bắt đầu bằng https://"); return; }
      await pmine({ notes: { [uid()]: { s: key, c: s.c, t: t || "Ảnh slide, ghi chép", u, at: Date.now() } } });
      toast("Đã thêm. Cảm ơn bạn!"); draw();
    });
  };
  draw();
  dlg.showModal();
}

/* ---------- events page ---------- */
function eventsHTML() {
  const now = Date.now();
  const up = eventsSorted(e => e.due >= now), past = eventsSorted(e => e.due < now).reverse();
  const exams = examBandsSoon(400);
  let html = '<div class="spread"><h2>Lịch thi & hạn nộp</h2><button type="button" class="primary" data-ev-new="">+ Thêm lịch thi hoặc hạn nộp</button></div>'
    + '<p class="sub">Tích <b>Mình đã nộp</b> để đánh dấu bài đã xong. Dấu tích lưu theo tài khoản của bạn, mở trên máy khác vẫn còn.</p>';
  if (exams.length) html += exams.map(examBandHTML).join("");
  html += up.length ? '<div class="evs">' + up.map(evItem).join("") + "</div>" : '<p class="muted">Chưa có hạn nào sắp tới.</p>';
  if (past.length) html += '<details class="past-evs"><summary>Đã qua (' + past.length + ")</summary><div class=\"evs\">" + past.map(evItem).join("") + "</div></details>";
  return html;
}
function openEventEditor(own, id, course) {
  const e = (id && allEvents().find(x => x.id === id && x.own === own)) || { k: "bt", c: course || "" };
  const dlg = $("#dlg");
  const def = e.due ? toLocalInput(e.due) : ymd(addD(new Date(), 7)) + "T23:59";
  dlg.innerHTML = '<form method="dialog" id="f-ev"><h3>' + (id ? "Sửa" : "Thêm") + " lịch thi hoặc hạn nộp</h3>"
    + '<div class="grid-form">'
    + '<label class="f" for="ev-k">Loại<select id="ev-k">' + Object.keys(KIND).map(k => '<option value="' + k + '"' + (k === e.k ? " selected" : "") + ">" + KIND[k] + "</option>").join("") + "</select></label>"
    + '<label class="f" for="ev-c">Môn<select id="ev-c"><option value="">Chung cả lớp</option>' + courseOptions(e.c || "", false) + "</select></label></div>"
    + '<label class="f" for="ev-t">Tiêu đề<input type="text" id="ev-t" value="' + esc(e.t || "") + '" placeholder="Ví dụ: Bài tập chương 2, Tiểu luận cuối kỳ" required></label>'
    + '<label class="f" for="ev-due">Hạn (hoặc giờ thi)<input type="datetime-local" id="ev-due" value="' + esc(def) + '" required></label>'
    + '<label class="f" for="ev-u">Link nộp bài hoặc đề bài (không bắt buộc)<input type="url" id="ev-u" value="' + esc(e.u || "") + '" placeholder="https://..."></label>'
    + '<label class="f" for="ev-note">Ghi chú<input type="text" id="ev-note" value="' + esc(e.note || "") + '" placeholder="Ví dụ: Nộp bản PDF, nhóm 3 người"></label>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="ev-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#ev-close").addEventListener("click", () => dlg.close());
  $("#f-ev").addEventListener("submit", ev => {
    ev.preventDefault();
    const t = $("#ev-t").value.trim(), due = fromLocalInput($("#ev-due").value), u = $("#ev-u").value.trim();
    if (!t) { toast("Nhập tiêu đề."); return; }
    if (!due) { toast("Chọn hạn."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    const item = { k: $("#ev-k").value, c: $("#ev-c").value, t, due, u: safeUrl(u), note: $("#ev-note").value.trim(), at: e.at || Date.now() };
    dlg.close();
    /* Mục mới lưu theo người thêm (kể cả admin); mục cũ của admin vẫn sửa tại chỗ */
    saveEvent(id ? own : me(), id || uid(), item, id ? "Đã sửa" : "Đã thêm. Cả lớp sẽ thấy đếm ngược và ở chuông thông báo.");
  });
}

/* ---------- campus map ---------- */
function mapHTML() {
  const rooms = {};
  allSessions().forEach(s => { if (s.mode === "off" && s.room && !s.past) { const r = s.room.replace(/^Phòng\s*/i, ""); (rooms[r] = rooms[r] || new Set()).add(C[s.c].n); } });
  const list = Object.keys(rooms).sort().map(r => {
    const m = r.match(/^(A\d+)\.(\d)(\d+)$/);
    return "<li><b>" + esc(r) + "</b>" + (m ? " (tòa " + m[1] + ", tầng " + m[2] + ", phòng " + m[2] + m[3] + ")" : "") + ": " + esc(Array.from(rooms[r]).join(", ")) + "</li>";
  }).join("");
  return '<h2>Sơ đồ trường ĐH Quy Nhơn</h2>'
    + '<p class="sub">Mã phòng có dạng <b>tòa.phòng</b>. Ví dụ <b>A7.309</b> là tòa A7, phòng 309 (tầng 3). Cổng chính nằm ở đường An Dương Vương, phía dưới ảnh.</p>'
    + (list ? '<div class="card"><h3>Phòng sắp học</h3><ul class="rooms">' + list + "</ul></div>" : "")
    + '<button type="button" class="mapbox" id="map-open" aria-label="Phóng to sơ đồ trường"><img src="so_do_lop_hoc.jpg" alt="Ảnh chụp từ trên cao khuôn viên ĐH Quy Nhơn, đánh dấu các tòa giảng đường A1 đến A8" loading="lazy" width="2048" height="2048"><span class="zoom-hint">Bấm để phóng to</span></button>';
}
function openLightbox(src, alt) {
  const lb = $("#lightbox");
  lb.innerHTML = '<div class="lb-bar"><span>' + esc(alt) + '</span><button type="button" id="lb-zoom">Xem cỡ thật</button><button type="button" class="primary" id="lb-close">' + ICON.x + " Đóng</button></div>"
    + '<div class="lb-img" id="lb-img"><img src="' + esc(src) + '" alt="' + esc(alt) + '"></div>';
  lb.showModal();
  const box = $("#lb-img");
  $("#lb-close").addEventListener("click", () => lb.close());
  $("#lb-zoom").addEventListener("click", e => {
    box.classList.toggle("zoom");
    e.currentTarget.textContent = box.classList.contains("zoom") ? "Vừa màn hình" : "Xem cỡ thật";
  });
  /* Bấm vào vùng tối ngoài ảnh cũng đóng */
  box.addEventListener("click", e => { if (e.target === box) lb.close(); });
}

/* ---------- members ---------- */
const zaloUrl = z => "https://zalo.me/" + z;
const bdText = bd => { const m = /^(\d{2})-(\d{2})$/.exec(bd || ""); return m ? m[2] + "/" + m[1] : ""; };
function membersHTML() {
  const admin = isAdmin(), h0 = me();
  const list = allMembers();
  const groups = STATE.groups;
  let html = '<h2>Nhóm Zalo của lớp</h2>'
    + (groups.length ? '<div class="groups">' + groups.map(g => '<div class="group"><b>' + esc(g.n) + "</b>" + (g.d ? '<span class="muted">' + esc(g.d) + "</span>" : "")
      + '<div class="row"><a class="btn sm zalo" href="' + esc(safeUrl(g.u)) + '" target="_blank" rel="noopener">Vào nhóm</a>'
      + (admin ? '<button type="button" class="link-btn" data-grp-edit="' + esc(g.id) + '">Sửa</button><button type="button" class="link-btn danger" data-grp-del="' + esc(g.id) + '">Xóa</button>' : "") + "</div></div>").join("") + "</div>"
      : '<p class="muted">Chưa có nhóm nào.</p>')
    + (admin ? '<div><button type="button" data-grp-new>+ Thêm nhóm Zalo</button></div>' : "");
  const noZalo = !zaloOf(h0);
  html += '<div class="spread"><h2>Thành viên lớp</h2><span class="muted">' + list.length + " người · " + list.filter(m => zaloOf(m.h)).length + " người có Zalo</span></div>"
    + (noZalo ? '<div class="strip"><span>Bạn chưa thêm số Zalo để các bạn nhắn cho bạn.</span> <button type="button" class="primary sm" data-profile>Thêm số Zalo</button></div>'
      : '<p class="sub">Bấm <b>Sửa hồ sơ</b> ở thẻ của bạn để đổi tên gọi, ảnh, số Zalo' + (bdayOn() ? ", ngày sinh" : "") + ".</p>")
    + (admin ? '<div><button type="button" data-zalo-bulk>Nhập số Zalo cho các bạn</button></div>' : "");
  if (admin) html += '<div class="card"><form id="f-member" class="panel"><h3>Thêm thành viên</h3>'
    + '<p class="sub" style="margin:0">Người mới đăng nhập được ngay. Trang chỉ lưu mã băm của email, không lưu email.</p><div class="grid-form">'
    + '<label class="f" for="mb-email">Email trường<input type="email" id="mb-email" placeholder="ten82925480xx@hv.qnu.edu.vn" required></label>'
    + '<label class="f" for="mb-name">Tên gọi<input type="text" id="mb-name" placeholder="Ví dụ: Minh" required></label>'
    + '</div><div><button class="primary" type="submit">Thêm thành viên</button></div></form></div>';
  html += '<div class="people">' + list.map(m => {
    const self = m.h === h0, z = zaloOf(m.h), bd = bdayOn() ? bdText(P(m.h).bd) : "";
    const st = admin ? attStats(m.h) : null;
    return '<div class="person' + (self ? " self" : "") + '">'
      + (self ? '<button type="button" class="av-btn" data-profile title="Sửa hồ sơ">' + avatarHTML(m.h, m.n, 48) + "</button>" : avatarHTML(m.h, m.n, 48))
      + '<div class="pn"><b>' + esc(m.n) + "</b>"
      + (self ? ' <span class="tag offl">Bạn</span>' : "") + (m.h === ADMIN_HASH ? ' <span class="tag admin">Admin</span>' : "")
      + (z ? '<div class="zl"><a class="btn sm zalo" href="' + esc(zaloUrl(z)) + '" target="_blank" rel="noopener">Nhắn Zalo</a><a class="muted" href="tel:' + esc(z) + '">' + esc(z) + "</a></div>" : '<div class="muted small">Chưa có Zalo</div>')
      + (bd ? '<div class="muted small">🎂 ' + esc(bd) + "</div>" : "")
      + (st && st.n ? '<div class="muted small">Vắng ' + st.a + "/" + st.n + " buổi đã điểm danh</div>" : "")
      + '<div class="row pa">' + (self ? '<button type="button" class="link-btn" data-profile>Sửa hồ sơ</button>' : "")
      + (admin && m.h !== ADMIN_HASH ? '<button type="button" class="link-btn danger" data-del-member="' + m.h + '">Xóa khỏi lớp</button>' : "") + "</div>"
      + "</div></div>";
  }).join("") + "</div>";
  return html;
}
function openGroupEditor(id) {
  const g = STATE.groups.find(x => x.id === id) || {};
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-grp"><h3>' + (id ? "Sửa" : "Thêm") + " nhóm Zalo</h3>"
    + '<label class="f" for="gp-n">Tên nhóm<input type="text" id="gp-n" value="' + esc(g.n || "") + '" placeholder="Ví dụ: Lớp KHDL K29" required></label>'
    + '<label class="f" for="gp-u">Link mời vào nhóm<input type="url" id="gp-u" value="' + esc(g.u || "") + '" placeholder="https://zalo.me/g/..." required></label>'
    + '<label class="f" for="gp-d">Mô tả ngắn (không bắt buộc)<input type="text" id="gp-d" value="' + esc(g.d || "") + '" placeholder="Ví dụ: Nhóm chính của lớp, có cả giáo vụ"></label>'
    + '<p class="sub" style="margin:0">Lấy link: mở nhóm trên Zalo → Tùy chọn → Link tham gia nhóm → Sao chép.</p>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="gp-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#gp-close").addEventListener("click", () => dlg.close());
  $("#f-grp").addEventListener("submit", e => {
    e.preventDefault();
    const n = $("#gp-n").value.trim(), u = safeUrl($("#gp-u").value);
    if (!n || !u) { toast("Nhập tên nhóm và link bắt đầu bằng https://"); return; }
    const item = { id: id || uid(), n, u, d: $("#gp-d").value.trim() };
    dlg.close();
    patch({ groups: id ? STATE.groups.map(x => x.id === id ? item : x) : STATE.groups.concat([item]) }, "Đã lưu nhóm Zalo");
  });
}
/* Admin điền giúp số Zalo cho cả lớp (vì admin có danh sách lớp). Mỗi bạn vẫn tự sửa được trong hồ sơ. */
function openZaloBulk() {
  const list = allMembers(), dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-zb"><h3>Số Zalo của các bạn</h3>'
    + '<p class="sub" style="margin:0">Điền hoặc sửa số rồi bấm Lưu. Để trống là xóa số. Mỗi bạn vẫn tự sửa được trong hồ sơ của mình.</p>'
    + '<div class="zb">' + list.map(m => '<label class="zb-i" for="zb-' + m.h.slice(0, 12) + '">' + avatarHTML(m.h, m.n, 28) + "<span>" + esc(m.n) + "</span>"
      + '<input type="tel" inputmode="numeric" maxlength="14" id="zb-' + m.h.slice(0, 12) + '" data-h="' + m.h + '" value="' + esc(zaloOf(m.h)) + '" placeholder="09xxxxxxxx"></label>').join("") + "</div>"
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="zb-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#zb-close").addEventListener("click", () => dlg.close());
  $("#f-zb").addEventListener("submit", async e => {
    e.preventDefault();
    const ch = [];
    for (const inp of $$("#f-zb input[data-h]")) {
      const h = inp.dataset.h, z = normZalo(inp.value);
      if (z && !/^[0-9]{9,11}$/.test(z)) { toast("Số của " + dispName(h) + " chưa đúng. Ví dụ: 0912345678"); inp.focus(); return; }
      if (z !== zaloOf(h)) ch.push([h, z]);
    }
    dlg.close();
    if (!ch.length) { toast("Không có số nào thay đổi."); return; }
    const ok = await Promise.all(ch.map(([h, z]) => pwrite(h, { zalo: z || DEL })));
    if (ok.every(Boolean)) toast("Đã lưu " + ch.length + " số Zalo");
  });
}
/* Ảnh đại diện: cắt vuông giữa ảnh, thu về 160×160, nén JPEG cho nhẹ */
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const S = 160, side = Math.min(img.naturalWidth, img.naturalHeight);
      const cv = document.createElement("canvas"); cv.width = cv.height = S;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, S, S);
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, S, S);
      URL.revokeObjectURL(url);
      resolve(cv.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}
/* Hồ sơ: mỗi người tự sửa tên gọi, ảnh, số Zalo (và ngày sinh nếu admin bật) */
function openProfile() {
  const dlg = $("#dlg"), h = me(), p = P(h);
  const n = dispName(h);
  let img; /* undefined = giữ nguyên, null = bỏ ảnh, chuỗi = ảnh mới */
  dlg.innerHTML = '<form method="dialog" id="f-prof"><h3>Hồ sơ của bạn</h3>'
    + '<div class="row"><span id="av-prev">' + avatarHTML(h, n, 80) + "</span>"
    + '<div class="panel" style="flex:1;gap:6px"><label class="f" for="av-file">Ảnh đại diện<input type="file" id="av-file" accept="image/*"></label>'
    + (avatarImg(h) ? '<div><button type="button" class="link-btn" id="av-clear">Bỏ ảnh, dùng chữ cái đầu</button></div>' : "") + "</div></div>"
    + '<label class="f" for="pf-n">Tên gọi<input type="text" id="pf-n" maxlength="40" value="' + esc(n) + '" required></label>'
    + '<label class="f" for="pf-z">Số Zalo (không bắt buộc)<input type="tel" id="pf-z" inputmode="numeric" maxlength="14" value="' + esc(p.zalo || "") + '" placeholder="09xxxxxxxx"></label>'
    + (bdayOn() ? '<label class="f" for="pf-bd">Sinh nhật (ngày/tháng, không cần năm)<input type="text" id="pf-bd" inputmode="numeric" maxlength="5" value="' + esc(bdText(p.bd)) + '" placeholder="dd/mm"></label>' : "")
    + '<p class="sub" style="margin:0">Cả lớp thấy tên, ảnh, số Zalo để nhắn cho nhau. Trang không có mật khẩu nên người ngoài rành kỹ thuật cũng có thể đọc được. Chỉ điền số Zalo nếu bạn thấy ổn.</p>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="pf-close">Đóng</button></div></form>';
  dlg.showModal();
  $("#pf-close").addEventListener("click", () => dlg.close());
  const clr = $("#av-clear");
  if (clr) clr.addEventListener("click", () => { img = null; $("#av-prev").innerHTML = '<span class="av" style="--s:80px;--h:210">' + esc(initials($("#pf-n").value)) + "</span>"; clr.hidden = true; });
  $("#av-file").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      img = await shrinkImage(f);
      $("#av-prev").innerHTML = '<span class="av" style="--s:80px"><img src="' + esc(img) + '" alt=""></span>';
    } catch (ex) { toast("Không đọc được ảnh này. Thử ảnh JPG hoặc PNG khác."); }
  });
  $("#f-prof").addEventListener("submit", async e => {
    e.preventDefault();
    const nn = $("#pf-n").value.trim().slice(0, 40);
    const z = normZalo($("#pf-z").value);
    if (z && !/^[0-9]{9,11}$/.test(z)) { toast("Số Zalo chưa đúng. Ví dụ: 0912345678"); return; }
    if (!nn) { toast("Nhập tên gọi."); return; }
    const data = { n: nn === memberName(h) ? DEL : nn, zalo: z || DEL, at: Date.now() };
    if (bdayOn()) {
      const v = $("#pf-bd").value.trim(), m = /^(\d{1,2})\/(\d{1,2})$/.exec(v);
      if (v && (!m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12)) { toast("Sinh nhật ghi dạng ngày/tháng, ví dụ 05/03"); return; }
      data.bd = m ? p2(+m[2]) + "-" + p2(+m[1]) : DEL;
    }
    if (img !== undefined) data.img = img || DEL;
    dlg.close();
    const ok = await pwrite(h, data, z ? "Đã lưu hồ sơ. Cả lớp thấy số Zalo của bạn ở tab Thành viên." : "Đã lưu hồ sơ");
    /* Ảnh kiểu cũ (bản trước) thì xóa đi khi đã đổi ảnh mới */
    if (ok && img !== undefined && AVL[h]) {
      if (DB.mode === "firebase") DB.fs.collection("avatars").doc(h).delete().catch(() => {});
      else { delete AVL[h]; store.set("khdl-demo-avatars", AVL); render(); }
    }
  });
}

/* ---------- attendance dialogs ---------- */
function openAbsence(key) {
  const s = sessionByKey(key); if (!s) return;
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-abs"><div><div class="eyebrow">' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part + "</div><h3>Báo vắng: " + esc(C[s.c].n) + "</h3></div>"
    + '<label class="f" for="ab-r">Lý do (cả lớp thấy, để ai đó nói lại với thầy cô khi điểm danh)<input type="text" id="ab-r" maxlength="80" placeholder="Ví dụ: Đi công tác, có xin phép cô"></label>'
    + '<div class="row"><button class="primary" type="submit">Báo vắng</button><button type="button" id="ab-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#ab-close").addEventListener("click", () => dlg.close());
  $("#f-abs").addEventListener("submit", e => {
    e.preventDefault(); dlg.close();
    pmine({ abs: { [key]: { r: $("#ab-r").value.trim().slice(0, 80), at: Date.now() } } }).then(ok => ok && toast("Đã báo vắng"));
  });
}
function openRoll(key) {
  const s = sessionByKey(key); if (!s) return;
  const roll = rollOf(key), reported = {};
  absList(key).forEach(x => (reported[x.h] = x));
  const list = allMembers();
  const absent = h => roll ? !!(roll.abs && roll.abs[h]) : !!reported[h];
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-roll"><div><div class="eyebrow">' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part + "</div><h3>Điểm danh: " + esc(C[s.c].n) + "</h3></div>"
    + '<p class="sub" style="margin:0">Bỏ tích người vắng. ' + (roll ? "Đang sửa điểm danh đã lưu." : "Người đã tự báo vắng được bỏ tích sẵn.") + ' <span id="rl-count"></span></p>'
    + '<div class="roll">' + list.map(m => '<label class="roll-i" for="rl-' + m.h.slice(0, 12) + '"><input type="checkbox" id="rl-' + m.h.slice(0, 12) + '" data-h="' + m.h + '"' + (absent(m.h) ? "" : " checked") + ">"
      + avatarHTML(m.h, m.n, 28) + "<span>" + esc(m.n) + (reported[m.h] ? "<small>Đã báo vắng" + (reported[m.h].r ? ": " + esc(reported[m.h].r) : "") + "</small>" : "") + "</span></label>").join("") + "</div>"
    + '<div class="row"><button class="primary" type="submit">Lưu điểm danh</button><button type="button" id="rl-all">Tích tất cả</button>'
    + (roll ? '<button type="button" id="rl-clear" class="danger">Xóa điểm danh</button>' : "") + '<button type="button" id="rl-close">Hủy</button></div></form>';
  dlg.showModal();
  const count = () => { const b = $$("#f-roll input[data-h]"); $("#rl-count").textContent = "Có mặt " + b.filter(x => x.checked).length + "/" + b.length + "."; };
  count();
  $$("#f-roll input[data-h]").forEach(x => x.addEventListener("change", count));
  $("#rl-all").addEventListener("click", () => { $$("#f-roll input[data-h]").forEach(x => (x.checked = true)); count(); });
  $("#rl-close").addEventListener("click", () => dlg.close());
  const clr = $("#rl-clear");
  if (clr) clr.addEventListener("click", () => { dlg.close(); patch({ att: { [key]: DEL } }, "Đã xóa điểm danh"); });
  $("#f-roll").addEventListener("submit", e => {
    e.preventDefault();
    const abs = {};
    $$("#f-roll input[data-h]").forEach(x => { abs[x.dataset.h] = x.checked ? DEL : 1; });
    dlg.close();
    patch({ att: { [key]: { abs, at: Date.now() } } }, "Đã lưu điểm danh");
  });
}

/* ---------- admin ---------- */
function courseOptions(sel, withKeep) {
  const groups = SEM.map(s => {
    const ks = s.elective ? ELECTIVES.map(e => e[0]) : s.id === "hk4" ? ["thuctap", "dean"] : s.courses;
    return '<optgroup label="' + s.k + '">' + ks.map(k => '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + esc(C[k].n) + "</option>").join("") + "</optgroup>";
  }).join("");
  return (withKeep ? '<option value="">Giữ môn theo lịch gốc</option>' : "") + groups;
}
function adminHTML() {
  const ad = isAdmin();
  return "<h2>" + (ad ? "Quản lý lớp" : "Đăng thông báo, thêm học bù") + "</h2>"
    + '<div class="card"><form id="f-notice" class="panel"><h3>Đăng thông báo</h3>'
    + '<label class="f" for="nt-text">Nội dung. Thông báo hiện ở chuông và Bảng tin, và bật lên 1 lần khi mỗi bạn mở trang.<textarea id="nt-text" placeholder="Ví dụ: Cô báo chiều thứ 7 (09/01) học online, chủ nhật nghỉ."></textarea></label>'
    + '<div><button class="primary" type="submit">Đăng thông báo</button></div></form></div>'
    + noticesHTML()
    + '<div class="card"><form id="f-extra" class="panel"><h3>Thêm buổi học bù</h3>'
    + '<p class="sub" style="margin:0">Thêm được mọi ngày từ thứ 2 đến chủ nhật. Nếu học thay cho một buổi khác, chọn buổi đó ở "Thay cho buổi" để tự chuyển nó thành Nghỉ.</p><div class="grid-form">'
    + '<label class="f" for="ex-for">Thay cho buổi (không bắt buộc)<select id="ex-for"><option value="">Không thay buổi nào</option>' + allSessions().filter(s => isClass(s) && !s.past).slice(0, 30).map(s => '<option value="' + s.key + '">' + s.slot.day + " " + fmtShort(s.at) + " " + s.slot.part.toLowerCase() + " · " + esc(C[s.c].n) + "</option>").join("") + "</select></label>"
    + '<label class="f" for="ex-date">Ngày<input type="date" id="ex-date" required></label>'
    + '<label class="f" for="ex-part">Buổi<select id="ex-part"><option value="Sáng">Sáng</option><option value="Chiều">Chiều</option><option value="Tối">Tối</option></select></label>'
    + gioField("ex-gio", SLOTS.find(x => x.part === "Sáng"), "", false)
    + '<label class="f" for="ex-c">Môn<select id="ex-c">' + courseOptions("", false) + "</select></label>"
    + '<label class="f" for="ex-mode">Hình thức<select id="ex-mode"><option value="off">Trên lớp</option><option value="on">Online</option></select></label>'
    + '<label class="f" for="ex-room" data-for-mode="off">Phòng<input type="text" id="ex-room" placeholder="A7.309"></label>'
    + '<label class="f" for="ex-link" data-for-mode="on" hidden>Link online của môn<input type="url" id="ex-link" placeholder="https://meet.google.com/..."></label>'
    + '<label class="f" for="ex-note">Ghi chú<input type="text" id="ex-note" placeholder="Học bù buổi 09/01"></label>'
    + '</div><div><button class="primary" type="submit">Thêm buổi</button></div></form></div>'
    + (ad ? adminOnlyHTML() : '<p class="sub">Cả lớp thấy tên bạn bên cạnh thông báo và buổi học bạn thêm. Muốn xóa buổi đã thêm: bấm <b>Sửa</b> trên thẻ buổi học.</p>');
}
function adminOnlyHTML() {
  return ''
    + '<div class="card"><form id="f-upload" class="panel"><h3>Thư mục Drive chung của lớp</h3>'
    + '<p class="sub" style="margin:0">Nơi cả lớp tải ảnh slide, file PDF, Word lên. Nút mở thư mục này hiện ở hộp "Ảnh slide, ghi chép", trang môn học và hộp đăng tin. '
    + 'Nhớ chia sẻ thư mục cho cả lớp quyền <b>Người chỉnh sửa</b> (hoặc "Bất kỳ ai có đường liên kết" là Người chỉnh sửa), không thì các bạn không tải lên được. Để trống là ẩn nút.</p>'
    + '<label class="f" for="up-u">Link thư mục<input type="url" id="up-u" value="' + esc(STATE.upload) + '" placeholder="https://drive.google.com/drive/folders/..."></label>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button>' + (uploadUrl() ? '<a href="' + esc(uploadUrl()) + '" target="_blank" rel="noopener">Mở thử</a>' : "") + "</div></form></div>"
    + '<div class="card"><h3>Tính năng</h3>'
    + '<label class="row" for="ft-bday"><input type="checkbox" id="ft-bday"' + (bdayOn() ? " checked" : "") + '> <span><b>Sinh nhật thành viên</b><br><span class="muted small">Bật thì mỗi người thêm được ngày sinh vào hồ sơ, và tab "2 tuần tới" nhắc sinh nhật trong 7 ngày tới. Tắt thì ẩn hết (dữ liệu vẫn giữ).</span></span></label>'
    + '<label class="row" for="ft-movies" style="margin-top:10px"><input type="checkbox" id="ft-movies"' + (moviesOn() ? " checked" : "") + '> <span><b>Cho cả lớp xem trang Phim</b><br><span class="muted small">Tắt thì chỉ mình bạn thấy tab Phim. Bật thì cả lớp xem được, nhưng vẫn chỉ bạn thêm, sửa, xóa.</span></span></label>'
    + '<label class="row" for="ft-duty" style="margin-top:10px"><input type="checkbox" id="ft-duty"' + (featOn("duty") ? " checked" : "") + '> <span><b>Trực nhật</b><br><span class="muted small">Bật thì có tab Trực nhật. Bạn chia người; thành viên xem, thêm người trực và tự đánh dấu đã trực.</span></span></label>'
    + '<label class="row" for="ft-album" style="margin-top:10px"><input type="checkbox" id="ft-album"' + (featOn("album") ? " checked" : "") + '> <span><b>Album kỷ niệm</b><br><span class="muted small">Bật thì có tab Album, ai cũng thêm được ảnh, chỉ bạn xóa được. Tắt thì ẩn hết (ảnh vẫn giữ).</span></span></label>'
    + '<label class="row" for="ft-blog" style="margin-top:10px"><input type="checkbox" id="ft-blog"' + (featOn("blog") ? " checked" : "") + '> <span><b>Blog cho cả lớp</b><br><span class="muted small">Tắt thì chỉ mình bạn thấy, để soạn bài trước. Bật thì cả lớp đọc và viết bài được.</span></span></label>'
    + '<label class="row" for="ft-anon" style="margin-top:10px"><input type="checkbox" id="ft-anon"' + (featOn("anon") ? " checked" : "") + '> <span><b>Hòm thư ẩn danh</b><br><span class="muted small">Bật thì có ô gửi ẩn danh ở trang Góp ý. Chỉ bạn đọc được.</span></span></label></div>'
    + '<div class="card"><h3>Việc khác</h3><ul class="rooms">'
    + '<li><b>Đổi lịch từng buổi:</b> tab Học kỳ, bấm vào ô; hoặc bấm Sửa ở tab "2 tuần tới".</li>'
    + '<li><b>Điểm danh:</b> nút Điểm danh hiện trên thẻ buổi học từ 3 giờ trước giờ học.</li>'
    + '<li><b>Tài liệu, link Drive, link online:</b> tab Môn học.</li>'
    + '<li><b>Lịch thi, hạn nộp:</b> tab Thi & hạn nộp.</li>'
    + '<li><b>Bình chọn, đăng ký đề tài, chia nhóm:</b> tab Bình chọn.</li>'
    + '<li><b>Thành viên, nhóm Zalo, nhập số Zalo cho các bạn:</b> tab Thành viên.</li>'
    + '<li><b>Lịch sử:</b> ai vào trang, ai thêm, sửa, xóa gì. Chỉ bạn xem được.</li>'
    + '<li><b>Sổ quỹ lớp:</b> tab Chia tiền → Sổ quỹ lớp. Ai cũng ghi được, chỉ admin sửa, xóa được.</li>'
    + '<li><b>Xóa bài bảng tin, tin nhắn chat không phù hợp:</b> admin thấy nút Xóa ở mọi bài.</li>'
    + '<li><b>Xem trang như các bạn thấy:</b> nút "Xem như thành viên" ở góc trên.</li></ul></div>';
}

/* ---------- edit dialog ---------- */
function openEditor(key) {
  const m = key.match(/^d(\d{4})(\d{2})(\d{2})s(\d{1,2})$/); if (!m) return;
  const fri = m[1] + "-" + m[2] + "-" + m[3], i = +m[4];
  const row = findRowByFri(fri);
  const s = cellAt(row, i);
  if (s && s.hol && !s.c) return; /* ngày lễ không sửa */
  const admin = isAdmin();
  if (!admin && !(s && s.c)) return; /* thành viên chỉ sửa buổi có sẵn, không thêm học bù */
  if (!admin) { openMemberEditor(key, s, row); return; }
  const ov = Object.assign({}, MOV[key] || {}, { c: (STATE.overrides[key] || {}).c });
  const slot = SLOTS[i];
  const day = addD(pd(fri), slot.d);
  const mode = (s && s.mode) || "off";
  const dlg = $("#dlg");
  const effC = () => $("#ed-c").value || (s && s.c) || "";
  const anyMember = activeProfiles().some(([h, p]) => p.ovr && p.ovr[key]);
  dlg.innerHTML = '<form method="dialog" id="f-edit"><div><div class="eyebrow">' + slot.day + " " + fmt(day) + " · " + slot.part + " " + (s ? s.time : slot.time) + "</div>"
    + "<h3>" + (s && s.c ? esc(C[s.c].n) : "Buổi trống: thêm buổi học bù") + "</h3></div>"
    + (ov.by ? '<p class="sub" style="margin:0">Đang theo cập nhật của <b>' + esc(dispName(ov.by)) + "</b>. Lưu ở đây sẽ thay bằng thông tin của admin.</p>" : "")
    + '<label class="f" for="ed-c">Môn<select id="ed-c">' + courseOptions(ov.c || "", !!(s && s.c)) + "</select></label>"
    + '<fieldset class="modes" style="border:0;padding:0;margin:0"><legend class="eyebrow" style="margin-bottom:6px">Hình thức</legend>'
    + ["off", "on", "cancel", "self"].map(md => '<label for="ed-m-' + md + '"><input type="radio" name="ed-m" id="ed-m-' + md + '" value="' + md + '"' + (md === mode ? " checked" : "") + ">" + MODE_LABEL[md] + "</label>").join("") + "</fieldset>"
    + gioField("ed-gio", slot, s && s.gio, mode !== "off" && mode !== "on")
    + '<label class="f" for="ed-room" data-for-mode="off"' + (mode === "off" ? "" : " hidden") + '>Phòng<input type="text" id="ed-room" value="' + esc(ov.room || "") + '" placeholder="' + esc(s && s.room ? s.room : "A7.309") + '"></label>'
    + '<label class="f" for="ed-link" data-for-mode="on"' + (mode === "on" ? "" : " hidden") + '><span>Link học online của môn <span id="ed-link-c"></span></span><input type="url" id="ed-link" placeholder="https://meet.google.com/..."><span class="hint-s">Dùng chung cho mọi buổi online của môn này. Đổi ở đây thì các buổi khác của môn cũng đổi theo.</span></label>'
    + '<label class="f" for="ed-note">Ghi chú cho cả lớp<input type="text" id="ed-note" value="' + esc(ov.note || "") + '" placeholder="Ví dụ: Thầy bận, học bù sau"></label>'
    + '<label class="row" for="ed-all" style="font-size:.88rem"><input type="checkbox" id="ed-all"> Áp dụng hình thức và ghi chú này cho cả cuối tuần ' + fmtShort(pd(fri)) + " – " + fmt(addD(pd(fri), 2)) + "</label>"
    + '<div class="row"><button class="primary" type="submit" id="ed-save">Lưu</button>'
    + (STATE.overrides[key] || anyMember ? '<button type="button" id="ed-reset">Khôi phục lịch gốc</button>' : "")
    + '<button type="button" id="ed-close">Hủy</button></div></form>';
  if (s && s.c && !ov.c) $("#ed-c").value = "";
  if (!(s && s.c) && ov.c) $("#ed-c").value = ov.c;
  /* Ô link hiện sẵn link của môn đang chọn */
  const fillLink = () => { const c = effC(); $("#ed-link").value = courseLink(c).meet || ""; $("#ed-link-c").textContent = c ? C[c].n : ""; };
  fillLink();
  $("#ed-c").addEventListener("change", fillLink);
  dlg.showModal();
  $$('input[name="ed-m"]', dlg).forEach(r => r.addEventListener("change", () => showForMode(dlg, r.value)));
  $("#ed-close").addEventListener("click", () => dlg.close());
  const reset = $("#ed-reset");
  /* Khôi phục: xóa thay đổi của admin và của mọi thành viên cho buổi này */
  if (reset) reset.addEventListener("click", async () => {
    dlg.close();
    const undo = o => { const d = { [key]: DEL }; if (o && o.for) d[o.for] = DEL; return d; };
    activeProfiles().forEach(([h, p]) => { if (p.ovr && p.ovr[key]) pwrite(h, { ovr: undo(p.ovr[key]) }); });
    await patch({ overrides: undo(STATE.overrides[key]) }, "Đã khôi phục lịch gốc");
  });
  $("#f-edit").addEventListener("submit", async e => {
    e.preventDefault();
    const c = $("#ed-c").value, cc = effC();
    const md = (dlg.querySelector('input[name="ed-m"]:checked') || {}).value || "off";
    /* Phòng chỉ lưu khi học trên lớp. Link chỉ lưu khi học online, và lưu vào môn */
    const room = md === "off" ? $("#ed-room").value.trim() : "";
    const link = md === "on" ? $("#ed-link").value.trim() : "";
    const note = $("#ed-note").value.trim();
    const gio = md === "off" || md === "on" ? cleanGio(slot, $("#ed-gio").value) : "";
    if (gio === null) { gioErr(slot); return; }
    if (link && !safeUrl(link)) { toast("Link phải bắt đầu bằng https://"); return; }
    if (!(s && s.c) && !c && md !== "cancel") { toast("Chọn môn cho buổi học bù."); return; }
    const now = Date.now();
    const p = { overrides: { [key]: { c: c || DEL, mode: md, gio: gio || DEL, room: room || DEL, note: note || DEL, link: DEL, at: now, h: me() } } };
    if (md === "on" && cc && link !== (courseLink(cc).meet || "")) p.clinks = { [cc]: { meet: link || DEL } };
    if ($("#ed-all").checked) {
      for (let j = 0; j < 6; j++) {
        if (j === i) continue;
        const sj = cellAt(row, j);
        if (!sj || !sj.c) continue;
        const k2 = keyOf(fri, j);
        const prev = STATE.overrides[k2] || {};
        p.overrides[k2] = { mode: md, gio: sj.gio || DEL, note: note || DEL, c: prev.c || DEL, room: md === "off" && prev.room ? prev.room : DEL, at: now, h: me() };
      }
    }
    dlg.close();
    await patch(p, "Đã lưu. Cả lớp sẽ thấy thay đổi.");
  });
}
/* Thành viên sửa buổi học: ví dụ hôm admin vắng, cô dặn buổi sau học online hoặc đổi phòng.
   Lưu vào hồ sơ người sửa, cả lớp thấy "Cập nhật bởi …", admin khôi phục được. */
function openMemberEditor(key, s, row) {
  const mineOv = (P(me()).ovr || {})[key];
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-medit2"><div><div class="eyebrow">' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part + " " + s.time + "</div>"
    + "<h3>Cập nhật buổi học: " + esc(C[s.c].n) + "</h3></div>"
    + '<p class="sub" style="margin:0">Dùng khi giảng viên dặn đổi lịch mà admin chưa kịp cập nhật. Cả lớp sẽ thấy tên bạn bên cạnh thay đổi.</p>'
    + '<fieldset class="modes" style="border:0;padding:0;margin:0"><legend class="eyebrow" style="margin-bottom:6px">Hình thức</legend>'
    + ["off", "on", "cancel", "self"].map(md => '<label for="me-m-' + md + '"><input type="radio" name="me-m" id="me-m-' + md + '" value="' + md + '"' + (md === s.mode ? " checked" : "") + ">" + MODE_LABEL[md] + "</label>").join("") + "</fieldset>"
    + gioField("me-gio", s.slot, s.gio, !isClass(s))
    + '<label class="f" for="me-room" data-for-mode="off"' + (s.mode === "off" ? "" : " hidden") + '>Phòng<input type="text" id="me-room" value="' + esc(s.room || "") + '" placeholder="A7.309"></label>'
    + '<label class="f" for="me-link" data-for-mode="on"' + (s.mode === "on" ? "" : " hidden") + '><span>Link học online buổi này</span><input type="url" id="me-link" value="' + esc(s.link || "") + '" placeholder="https://meet.google.com/..."></label>'
    + '<label class="f" for="me-note">Ghi chú cho cả lớp<input type="text" id="me-note" maxlength="200" value="' + esc(s.note || "") + '" placeholder="Ví dụ: Cô dặn mang laptop, làm bài kiểm tra 15 phút"></label>'
    + '<label class="row" for="me-all" style="font-size:.88rem"><input type="checkbox" id="me-all"> Áp dụng hình thức và ghi chú này cho cả cuối tuần</label>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button>'
    + (mineOv ? '<button type="button" id="me-undo">' + (mineOv.c ? "Xóa buổi học bù này" : "Bỏ thay đổi của mình") + "</button>" : "")
    + '<button type="button" id="me-close">Hủy</button></div></form>';
  dlg.showModal();
  $$('input[name="me-m"]', dlg).forEach(r => r.addEventListener("change", () => showForMode(dlg, r.value)));
  $("#me-close").addEventListener("click", () => dlg.close());
  const undo = $("#me-undo");
  if (undo) undo.addEventListener("click", () => { dlg.close(); const o = { [key]: DEL }; if (mineOv.for) o[mineOv.for] = DEL; pmine({ ovr: o }, mineOv.c ? "Đã xóa buổi học bù" : "Đã bỏ thay đổi của bạn"); });
  $("#f-medit2").addEventListener("submit", e => {
    e.preventDefault();
    const md = (dlg.querySelector('input[name="me-m"]:checked') || {}).value || "off";
    const room = md === "off" ? $("#me-room").value.trim().slice(0, 40) : "";
    const link = md === "on" ? $("#me-link").value.trim() : "";
    const note = $("#me-note").value.trim().slice(0, 200);
    if (link && !safeUrl(link)) { toast("Link phải bắt đầu bằng https://"); return; }
    const gio = md === "off" || md === "on" ? cleanGio(s.slot, $("#me-gio").value) : "";
    if (gio === null) { gioErr(s.slot); return; }
    const now = Date.now(), o = { [key]: { mode: md, gio, room, link: safeUrl(link), note, at: now } };
    if ($("#me-all").checked) {
      for (let j = 0; j < 6; j++) {
        const sj = cellAt(row, j);
        if (j === s.i || !sj || !sj.c || sj.past) continue;
        o[keyOf(row.fri, j)] = { mode: md, gio: sj.gio, room: md === "off" ? (sj.room || "") : "", link: "", note, at: now };
      }
    }
    dlg.close();
    pmine({ ovr: o }, "Đã cập nhật. Cả lớp sẽ thấy ở chuông thông báo.");
  });
}

let gotoMat = "";
/* Hiện ô nhập theo hình thức học: phòng cho trên lớp, link cho online */
function showForMode(scope, md) {
  $$("[data-for-mode]", scope).forEach(el => { el.hidden = !el.dataset.forMode.split(" ").includes(md); });
}

/* ---------- bindings ---------- */
function bindMain(tab) {
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
  const each = (sel, fn) => $$(sel).forEach(el => el.addEventListener("click", () => fn(el)));
  on("#logout", "click", logout);
  on("#bell", "click", openBell);
  each("[data-zalo-bulk]", openZaloBulk);
  /* bảng tin */
  each("[data-news-new]", () => openNewsEditor(""));
  each("[data-news-rd]", b => {
    const k = b.dataset.newsRd, read = !!readMap()[k];
    if (read) { newsKeep.add(k); newsSeen.delete(k); pmine({ rd: { [k]: DEL } }); }
    else { newsSeen.delete(k); pmine({ rd: { [k]: 1 } }); }
    store.set("khdl-news-seen", Array.from(newsSeen));
  });
  each("[data-news-edit]", b => openNewsEditor(b.dataset.newsEdit));
  each("[data-news-del]", b => { if (confirm("Xóa tin này?")) colWrite("news", b.dataset.newsDel, null, "Đã xóa"); });
  each("[data-news-img]", b => {
    const [id, i] = b.dataset.newsImg.split("|"), x = NEWS.find(n => n.id === id); if (!x) return;
    openLightbox(newsImgs(x)[+i], "Ảnh " + (+i + 1) + "/" + newsImgs(x).length + " · " + dispName(x.h));
  });
  each("[data-code-new]", b => openTipEditor(b.dataset.codeNew, true));
  each("[data-pin]", b => { const k = b.dataset.pin, on = !STATE.pins[k]; patch({ pins: { [k]: on ? Date.now() : DEL } }, on ? "Đã ghim lên đầu Bảng tin" : "Đã bỏ ghim"); });
  /* chia tiền */
  const billOf = s => { const [o, id] = s.split("|"); return findBill(o, id); };
  each("[data-bill-new]", () => openBillEditor("", ""));
  each("[data-bill-edit]", b => { const [o, id] = b.dataset.billEdit.split("|"); openBillEditor(o, id); });
  each("[data-qr-zoom]", b => { const q = P(b.dataset.qrZoom).qr; if (AV_OK.test(q || "")) openLightbox(q, "Mã QR chuyển khoản của " + dispName(b.dataset.qrZoom)); });
  each("[data-bill-pay]", b => { const x = billOf(b.dataset.billPay); if (x) openBillPay(x); });
  each("[data-bill-sent]", b => {
    const x = billOf(b.dataset.billSent); if (!x) return;
    const on = !((P(me()).paid || {})[x.id]);
    pmine({ paid: { [x.id]: on ? Date.now() : DEL } }, on ? "Đã báo cho " + dispName(x.own) + " là bạn đã chuyển" : "Đã hủy báo chuyển");
  });
  each("[data-bill-ok]", b => {
    const [o, id, h] = b.dataset.billOk.split("|"), x = findBill(o, id); if (!x) return;
    pwrite(o, { bills: { [id]: { ok: { [h]: (x.ok || {})[h] ? DEL : Date.now() } } } });
  });
  each("[data-bill-close]", b => { const x = billOf(b.dataset.billClose); if (x) pwrite(x.own, { bills: { [x.id]: { closed: !x.closed } } }, x.closed ? "Đã mở lại" : "Đã đóng khoản thu"); });
  each("[data-bill-del]", b => { const x = billOf(b.dataset.billDel); if (x && confirm("Xóa khoản thu \"" + x.t + "\"?")) pwrite(x.own, { bills: { [x.id]: DEL } }, "Đã xóa"); });
  each("[data-bill-fund]", b => { const x = billOf(b.dataset.billFund); if (x) billToFund(x); });
  /* sổ quỹ */
  each("[data-fund-new]", b => openFundEditor(b.dataset.fundNew, ""));
  each("[data-fund-edit]", b => openFundEditor("", b.dataset.fundEdit));
  each("[data-fund-del]", b => { const x = FUND.find(y => y.id === b.dataset.fundDel); if (x && confirm("Xóa \"" + x.t + "\" (" + money(x.amt) + ") khỏi sổ quỹ?")) fundWrite(x.id, null, null, "Đã xóa"); });
  on("[data-fund-xls]", "click", exportFund);
  each("[data-receipt]", b => openReceipt(b.dataset.receipt));
  const two = s => s.split("|");
  /* dùng chung */
  each("[data-more]", b => { const c = b.dataset.more; SUB[c].n *= 2; syncSubs(c); });
  on("#s-q", "input", e => { sQ = e.target.value; $("#s-r").innerHTML = searchRes(); });
  /* lịch sử */
  each("[data-lg-a]", b => { lgA = b.dataset.lgA; render(); });
  on("#lg-h", "change", e => { lgH = e.target.value; render(); });
  /* hỏi đáp, tóm tắt */
  each("[data-hd-c]", b => { hdC = b.dataset.hdC; render(); });
  each("[data-hd-ask]", b => openAsk(...two(b.dataset.hdAsk)));
  each("[data-hd-ans]", b => openAnswer(...two(b.dataset.hdAns)));
  each("[data-hd-del]", b => { const [f, h, id] = two(b.dataset.hdDel); if (confirm(f === "qs" ? "Xóa câu hỏi này cùng các câu trả lời?" : "Xóa câu trả lời này?")) pwrite(h, { [f]: { [id]: DEL } }, "Đã xóa"); });
  each("[data-hd-best]", b => { const [h, q, a] = two(b.dataset.hdBest); pwrite(h, { qs: { [q]: { best: ((P(h).qs || {})[q] || {}).best === a ? DEL : a } } }, "Đã lưu"); });
  each("[data-sum]", b => openSum(b.dataset.sum));
  /* ghép nhóm, mượn đồ */
  each("[data-grp2-new]", () => openGrp("", ""));
  each("[data-grp2-edit]", b => openGrp(...two(b.dataset.grp2Edit)));
  each("[data-grp2-del]", b => { const [h, id] = two(b.dataset.grp2Del); if (confirm("Xóa tin này?")) pwrite(h, { grp: { [id]: DEL } }, "Đã xóa"); });
  each("[data-grp2-close]", b => { const [h, id] = two(b.dataset.grp2Close); pwrite(h, { grp: { [id]: { closed: !((P(h).grp || {})[id] || {}).closed } } }, "Đã lưu"); });
  each("[data-lend-new]", () => openLend("", ""));
  each("[data-lend-edit]", b => openLend(...two(b.dataset.lendEdit)));
  each("[data-lend-del]", b => { const [h, id] = two(b.dataset.lendDel); if (confirm("Xóa mục này?")) pwrite(h, { lend: { [id]: DEL } }, "Đã xóa"); });
  each("[data-lend-to]", b => openLendTo(...two(b.dataset.lendTo)));
  each("[data-lend-back]", b => { const [h, id] = two(b.dataset.lendBack); pwrite(h, { lend: { [id]: { to: DEL, since: DEL, due: DEL } } }, "Đã ghi là đã trả"); });
  /* vòng quay */
  on("#wh-go", "click", spin);
  $$("[data-wh]").forEach(x => x.addEventListener("change", () => { if (x.checked) WH.off.delete(x.dataset.wh); else WH.off.add(x.dataset.wh); WH.res = ""; if (!WH.busy) render(); }));
  on("#wh-x", "input", e => { WH.extra = e.target.value; WH.res = ""; });
  on("#wh-x", "change", () => { if (!WH.busy) render(); });
  on("#wh-all", "click", () => { WH.off.clear(); WH.res = ""; if (!WH.busy) render(); });
  on("#wh-none", "click", () => { allMembers().forEach(m => WH.off.add(m.h)); WH.res = ""; if (!WH.busy) render(); });
  on("#wh-drop", "click", () => { const m = allMembers().find(x => x.n === WH.res && !WH.off.has(x.h)); if (m) WH.off.add(m.h); else WH.extra = WH.extra.split("\n").filter(x => x.trim() !== WH.res).join("\n"); WH.res = ""; render(); });
  on("#wh-chat", "click", () => colWrite("chat", uid(), { h: me(), t: "🎡 Vòng quay may mắn: " + WH.res, at: Date.now() }, "Đã gửi vào chat"));
  /* góp ý */
  each("[data-fb-new]", openFeedback);
  each("[data-fb-rep]", b => openFeedbackReply(b.dataset.fbRep));
  each("[data-fb-del]", b => { if (confirm("Xóa góp ý này?")) colWrite("feedback", b.dataset.fbDel, null, "Đã xóa"); });
  each("[data-fb-img]", b => { const x = XC.feedback.find(y => y.id === b.dataset.fbImg); if (x) openLightbox(x.img, "Ảnh góp ý của " + dispName(x.h)); });
  on("#f-anon", "submit", e => { e.preventDefault(); sendAnon(); });
  each("[data-an-del]", b => { if (confirm("Xóa thư này?")) colWrite("anon", b.dataset.anDel, null, "Đã xóa"); });
  /* blog */
  each("[data-bl-new]", () => openBlogEditor(""));
  each("[data-bl-g]", b => { blG = b.dataset.blG; render(); });
  each("[data-bl-edit]", b => openBlogEditor(b.dataset.blEdit));
  each("[data-bl-del]", b => { const x = blogOf(b.dataset.blDel); if (x && confirm("Xóa bài \"" + x.t + "\"?")) colWrite("blog", x.id, null, "Đã xóa").then(ok => { if (ok) { delete BOLD[x.id]; location.hash = "blog"; } }); });
  if (tab === "blog") {
    const id = route().k, x = id && blogOf(id), w = $("#bl-wait");
    if (x && $("#bl-md")) { mdInto($("#bl-md"), x.md); if (x.h !== me() && !readMap()["w_" + id] && x.at > Date.now() - 30 * 864e5) setTimeout(() => pmine({ rd: { ["w_" + id]: 1 } }), 0); }
    /* Bài cũ hơn số bài đã tải: lấy riêng bài đó */
    else if (w) docGet("blog", id).then(d => { if (d && d.md) { BOLD[id] = Object.assign({}, d, { id }); renderSoon(); } else w.textContent = "Không tìm thấy bài này."; }).catch(() => { w.textContent = "Không tải được bài. Kiểm tra mạng rồi thử lại."; });
  }
  /* Đang mở trang nào thì mục mới của trang đó coi như đã đọc (mỗi mục ghi một lần) */
  const pre = { "hoi-dap": hdC ? [] : ["q_", "a_"], "gop-y": ["g_", "h_"] }[tab];
  if (pre && session.user && DB.loaded && DB.profLoaded && !document.hidden) {
    const ids = notifItems().filter(x => pre.includes(x.id.slice(0, 2)) && isUnread(x) && !rdDone.has(x.id)).map(x => x.id);
    ids.forEach(x => rdDone.add(x));
    if (ids.length) setTimeout(() => pmine({ rd: Object.fromEntries(ids.map(x => [x, 1])) }), 0);
  }
  /* trực nhật */
  on("#f-duty", "submit", e => { e.preventDefault(); const n = Math.min(10, Math.max(1, +$("#du-n").value || 2)), tasks = $("#du-t").value.trim(); $$("#f-duty input, #f-duty textarea").forEach(x => x.blur()); patch({ duty: { n, tasks } }, "Đã lưu"); });
  on("#du-auto", "click", () => autoDuty(false));
  on("#du-reset", "click", () => { if (confirm("Bỏ phân công từ hôm nay trở đi và chia lại?")) autoDuty(true); });
  each("[data-duty-edit]", b => openDutyEditor(b.dataset.dutyEdit));
  each("[data-duty-add]", b => openDutyAdd(b.dataset.dutyAdd));
  each("[data-duty-done]", b => { const d = b.dataset.dutyDone; pmine({ dty: { [d]: (P(me()).dty || {})[d] ? DEL : 1 } }); });
  /* album */
  each("[data-alb-new]", openAlbumEditor);
  each("[data-alb-g]", b => { albG = b.dataset.albG; render(); });
  each("[data-alb-open]", b => { const x = ALBUM.find(y => y.id === b.dataset.albOpen); if (x) openLightbox(x.img, [x.g, x.t, dispName(x.h)].filter(Boolean).join(" · ")); });
  each("[data-alb-del]", b => { if (confirm("Xóa mục này khỏi album?")) colWrite("album", b.dataset.albDel, null, "Đã xóa"); });
  on("#alb-more", "click", () => { albLimit += 40; syncAlbum(true); });
  /* phim */
  each("[data-mv-new]", () => openMovieEditor(""));
  each("[data-mv-edit]", b => openMovieEditor(b.dataset.mvEdit));
  each("[data-mv-del]", b => { const m = MOVIES.find(x => x.id === b.dataset.mvDel); if (m && confirm("Xóa phim \"" + m.t + "\"?")) colWrite("movies", m.id, null, "Đã xóa").then(ok => { if (ok && route().k === m.id) location.hash = "phim"; }); });
  if (tab === "phim" && route().k) { const m = MOVIES.find(x => x.id === route().k); $$("[data-mv-md]").forEach(el => el.dataset.mvMd === "sum" ? mdInto(el, m.sum) : mdInto(el, qaOf(m)[+el.dataset.mvMd].a));
    if (m && !mvPics) loadMvPics().then(() => { if (route().k === m.id && picOf(m)) renderSoon(); }); }
  each("[data-act]", b => openActor(b.dataset.act));
  each("[data-char]", b => openLightbox(b.dataset.char, b.dataset.cap));
  each("[data-act-all]", b => { mvCastAll = b.dataset.actAll; render(); });
  each("[data-pic]", b => openLightbox(b.dataset.pic, (MOVIES.find(x => x.id === route().k) || {}).t || ""));
  $$("#panel .act-i img").forEach(i => imgRetry(i, () => i.remove()));
  $$("[data-pic] img").forEach(i => imgRetry(i, () => i.parentNode.remove()));
  each("[data-mv-seen]", b => { const m = MOVIES.find(x => x.id === b.dataset.mvSeen); if (m) colWrite("movies", m.id, m.eps ? epPatch(m, m.seen ? [] : allEps(m.eps)) : { seen: m.seen ? 0 : Date.now() }); });
  each("[data-ep]", b => { const [id, n] = b.dataset.ep.split("|"), m = MOVIES.find(x => x.id === id); if (!m) return; const w = epSeen(m); colWrite("movies", id, epPatch(m, w.includes(+n) ? w.filter(x => x !== +n) : w.concat([+n]).sort((a, b) => a - b))); });
  each("[data-qa]", b => { const [id, i] = b.dataset.qa.split("|"); openQaEditor(id, +i); });
  each("[data-mv-mcu]", b => addMarvel(!!b.dataset.mvMcu));
  each("[data-mv-sums]", addMarvelSums);
  each("[data-mv-poll]", openMoviePoll);
  each("[data-mv-s]", b => { mvSort = b.dataset.mvS; render(); });
  each("[data-mv-f]", b => { mvFilter = b.dataset.mvF; render(); });
  each("[data-mv-g]", b => { mvGroup = b.dataset.mvG; render(); });
  /* chat */
  if (tab === "chat") {
    fillChat(true);
    const ta = $("#ch-t"), touch = window.matchMedia && matchMedia("(pointer:coarse)").matches;
    const grow = () => { ta.style.height = ""; ta.style.height = Math.min(ta.scrollHeight + 2, 160) + "px"; };
    ta.addEventListener("input", () => { chatDraft = ta.value; grow(); });
    $("#ch-ed-x").addEventListener("click", () => setChatEdit(""));
    ta.addEventListener("keydown", e => { if (e.key === "Escape" && chEdit) setChatEdit(""); if (e.key === "Enter" && !e.shiftKey && !touch && !e.isComposing) { e.preventDefault(); sendChat(); } });
    $("#f-chat").addEventListener("submit", e => { e.preventDefault(); sendChat(); ta.focus(); });
    if (chatDraft) grow();
  }
  on("#me-av", "click", openProfile);
  on("#install-go", "click", async () => { if (!installEvt) return; installEvt.prompt(); const r = await installEvt.userChoice.catch(() => ({})); if (r && r.outcome === "accepted") store.set("khdl-install-done", 1); installEvt = null; render(); });
  on("#install-ios", "click", openIOSInstall);
  on("#install-done", "click", () => { store.set("khdl-install-done", 1); render(); });
  on("#install-later", "click", () => { store.set("khdl-install-later", Date.now() + 7 * 864e5); render(); });
  on("#preview-on", "click", () => { session.preview = true; render(); toast("Đang xem như thành viên. Bấm \"Trở về admin\" để sửa lịch."); });
  on("#preview-off", "click", () => { session.preview = false; render(); });
  on("#to-admin", "click", () => { store.del("khdl-user"); session.user = null; $("#app").innerHTML = ""; render(); });
  on("#map-open", "click", () => openLightbox("so_do_lop_hoc.jpg", "Sơ đồ các tòa giảng đường ĐH Quy Nhơn"));
  each("[data-profile]", openProfile);
  $$("[data-edit]").forEach(el => {
    const go = () => openEditor(el.dataset.edit);
    el.addEventListener("click", go);
    if (el.tagName === "TD") el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
  each("[data-abs]", b => openAbsence(b.dataset.abs));
  each("[data-unabs]", b => pmine({ abs: { [b.dataset.unabs]: DEL } }).then(ok => ok && toast("Đã hủy báo vắng")));
  each("[data-roll]", b => openRoll(b.dataset.roll));
  each("[data-notes]", b => openNotes(b.dataset.notes));
  each("[data-del-notice]", b => {
    const id = b.dataset.delNotice, n = allNotices().find(x => x.id === id); if (!n || !confirm("Xóa thông báo này?")) return;
    if (n.own) pwrite(n.own, { ntc: { [id]: DEL } }, "Đã xóa thông báo"); else patch({ notices: STATE.notices.filter(x => x.id !== id) }, "Đã xóa thông báo");
  });
  each("[data-del-mat]", b => {
    const [k, o, id] = b.dataset.delMat.split("|");
    if (confirm("Xóa tài liệu này?")) saveMat(k, o, id, DEL, "Đã xóa tài liệu");
  });
  each("[data-edit-mat]", b => { const [k, o, id] = b.dataset.editMat.split("|"); openMatEditor(k, o, id); });
  $$("[data-add-mat]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const k = f.dataset.addMat;
    const u = safeUrl($("#mu-" + k).value), t = $("#mt-" + k).value.trim();
    if (!u) { toast("Dán link bắt đầu bằng https://"); return; }
    $("#mu-" + k).blur(); $("#mt-" + k).blur();
    /* Tài liệu mới lưu theo người thêm (kể cả admin), để ai thêm thì người đó sửa, xóa được */
    pmine({ mats: { [uid()]: { c: k, t: t || u, u, at: Date.now() } } }, "Đã thêm tài liệu cho " + C[k].n + ". Cả lớp sẽ thấy ở chuông thông báo.");
  }));
  $$("[data-clink]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const k = f.dataset.clink, d = $("#cd-" + k).value.trim(), m = $("#cm-" + k).value.trim();
    if ((d && !safeUrl(d)) || (m && !safeUrl(m))) { toast("Link phải bắt đầu bằng https://"); return; }
    $("#cd-" + k).blur(); $("#cm-" + k).blur();
    patch({ clinks: { [k]: { drive: d || DEL, meet: m || DEL } } }, "Đã lưu link của " + C[k].n);
  }));
  each("[data-ev-new]", b => openEventEditor("", "", b.dataset.evNew));
  each("[data-ev-edit]", b => { const [o, id] = b.dataset.evEdit.split("|"); openEventEditor(o, id); });
  each("[data-ev-del]", b => { const [o, id] = b.dataset.evDel.split("|"); if (confirm("Xóa mục này?")) saveEvent(o, id, DEL, "Đã xóa"); });
  $$("[data-evdone]").forEach(x => x.addEventListener("change", () => {
    const id = x.dataset.evdone, loc = store.get("khdl-ev-done", {});
    if (loc[id]) { delete loc[id]; store.set("khdl-ev-done", loc); }
    pmine({ evd: { [id]: x.checked ? 1 : DEL } }); render();
  }));
  each("[data-grp-new]", () => openGroupEditor(""));
  each("[data-grp-edit]", b => openGroupEditor(b.dataset.grpEdit));
  each("[data-grp-del]", b => { if (confirm("Xóa nhóm này khỏi danh sách?")) patch({ groups: STATE.groups.filter(x => x.id !== b.dataset.grpDel) }, "Đã xóa nhóm"); });
  /* bình chọn */
  each("[data-poll-new]", () => openPollEditor("", ""));
  each("[data-poll-edit]", b => { const [o, id] = b.dataset.pollEdit.split("|"); openPollEditor(o, id); });
  each("[data-poll-lock]", b => { const [o, id] = b.dataset.pollLock.split("|"), p = findPoll(o, id); if (p) savePoll(o, id, { closed: !p.closed }, p.closed ? "Đã mở lại" : "Đã khóa"); });
  each("[data-poll-del]", b => { const [o, id] = b.dataset.pollDel.split("|"); if (confirm("Xóa bình chọn này? Các phiếu đã chọn sẽ không còn hiện.")) savePoll(o, id, DEL, "Đã xóa"); });
  each("[data-vote]", b => { const [o, pid, i] = b.dataset.vote.split("|"); vote(o, pid, +i); });
  /* rủ nhau */
  each("[data-post-new]", () => openPostEditor(me(), ""));
  each("[data-post-edit]", b => { const [o, id] = b.dataset.postEdit.split("|"); openPostEditor(o, id); });
  each("[data-post-del]", b => { const [o, id] = b.dataset.postDel.split("|"); if (confirm("Xóa lời rủ này?")) pwrite(o, { posts: { [id]: DEL } }, "Đã xóa"); });
  each("[data-join]", b => { const id = b.dataset.join, j = (P(me()).joins || {})[id]; pmine({ joins: { [id]: j ? DEL : Date.now() } }); });
  /* đề cũ, kinh nghiệm */
  each("[data-tip-new]", b => openTipEditor(b.dataset.tipNew));
  each("[data-tip-del]", b => { const [o, id] = b.dataset.tipDel.split("|"); if (confirm("Xóa mục này?")) pwrite(o, { tips: { [id]: DEL } }, "Đã xóa"); });
  /* môn tự chọn */
  $$(".opts input").forEach(inp => inp.addEventListener("change", e => {
    const k = e.target.dataset.k;
    if (e.target.checked) { if (picks.length < 5 && !picks.includes(k)) picks.push(k); } else picks = picks.filter(x => x !== k);
    syncPicks(); render();
    const again = $("#el-" + k); if (again) again.focus();
  }));
  $$(".preset[data-p]").forEach(b => b.addEventListener("click", () => {
    const pr = PRESETS.find(x => x.id === b.dataset.p); picks = pr ? pr.ks.slice() : [];
    syncPicks(); render();
    const again = $("#" + b.id); if (again) again.focus();
  }));
  on("#f-upload", "submit", e => {
    e.preventDefault();
    const v = cleanDrive($("#up-u").value);
    if (v && !safeUrl(v)) { toast("Link phải bắt đầu bằng https://"); return; }
    $("#up-u").blur();
    patch({ upload: v }, v ? "Đã lưu thư mục Drive của lớp" : "Đã ẩn nút thư mục Drive");
  });
  on("#ft-movies", "change", e => patch({ features: { movies: e.target.checked } }, e.target.checked ? "Cả lớp xem được trang Phim" : "Đã ẩn trang Phim với cả lớp"));
  [["duty", "tab Trực nhật"], ["album", "tab Album"], ["blog", "Blog cho cả lớp"], ["anon", "Hòm thư ẩn danh"]].forEach(([k, n]) => on("#ft-" + k, "change", e => patch({ features: { [k]: e.target.checked } }, (e.target.checked ? "Đã bật " : "Đã tắt ") + n)));
  on("#ft-bday", "change", e => patch({ features: { bday: e.target.checked } }, e.target.checked ? "Đã bật sinh nhật" : "Đã tắt sinh nhật"));
  on("#f-notice", "submit", e => {
    e.preventDefault();
    const text = $("#nt-text").value.trim(); if (!text) { toast("Nhập nội dung thông báo."); return; }
    $("#nt-text").value = ""; $("#nt-text").blur();
    if (!isAdmin()) { pmine({ ntc: { [uid()]: { text: text.slice(0, 2000), at: Date.now() } } }, "Đã đăng. Cả lớp thấy tên bạn bên cạnh thông báo."); return; }
    /* h: người đăng, để không tự báo cho chính mình */
    patch({ notices: STATE.notices.concat([{ id: uid(), text, at: Date.now(), h: me() }]) }, "Đã đăng thông báo");
  });
  on("#f-extra", "submit", e => {
    e.preventDefault();
    const fx = $("#f-extra");
    const v = $("#ex-date").value; if (!v) { toast("Chọn ngày."); return; }
    const dt = pd(v), dow = dt.getDay(), part = $("#ex-part").value;
    const d = dow === 0 ? 2 : dow - 5, fri = addD(dt, -d), i = SLOTS.findIndex(x => x.d === d && x.part === part);
    const md = $("#ex-mode").value, c = $("#ex-c").value;
    const room = md === "off" ? $("#ex-room").value.trim() : "";
    const link = md === "on" ? $("#ex-link").value.trim() : "";
    if (link && !safeUrl(link)) { toast("Link phải bắt đầu bằng https://"); return; }
    const gio = cleanGio(SLOTS[i], $("#ex-gio").value);
    if (gio === null) { gioErr(SLOTS[i]); return; }
    const key = keyOf(ymd(fri), i), from = sessionByKey($("#ex-for").value), note = $("#ex-note").value.trim().slice(0, 200), ad = isAdmin(), at = Date.now();
    const cur = sessionByKey(key), when = s => s.slot.day + " " + fmtShort(addD(pd(s.row.fri), s.slot.d)) + " " + s.slot.part.toLowerCase();
    if (from && from.key === key) { toast("Buổi học bù trùng với buổi được thay."); return; }
    if (cur && isClass(cur)) {
      if (!ad) { toast("Buổi đó đã có lịch môn " + C[cur.c].n + "."); return; }
      if (!confirm("Buổi đó đang có lịch môn " + C[cur.c].n + ". Thay bằng " + C[c].n + "?")) return;
    }
    if (!ad && dayStart(dt) < dayStart(new Date())) { toast("Chọn ngày từ hôm nay trở đi."); return; }
    /* admin: trường trống thì xóa giá trị cũ; thành viên: ghi vào hồ sơ của mình */
    const E = ad ? DEL : "", o = { [key]: { c, mode: md, gio: gio || E, room: room || E, note: note || (from ? "Học thay buổi " + when(from) : E), link: ad ? DEL : safeUrl(link), at } };
    /* for: buổi được thay, để khi xóa buổi học bù thì buổi đó trở lại bình thường */
    if (from) o[key].for = from.key; else if (ad) o[key].for = DEL;
    if (from) o[from.key] = { mode: "cancel", room: E, link: E, note: "Chuyển sang " + when({ slot: SLOTS[i], row: { fri: ymd(fri) } }), at };
    $$("#f-extra input, #f-extra select").forEach(x => x.blur());
    if (ad) {
      for (const k in o) o[k].h = me();
      const p = { overrides: o }; if (link) p.clinks = { [c]: { meet: link } };
      patch(p, "Đã thêm buổi học bù");
    } else pmine({ ovr: o }, "Đã thêm buổi học bù. Cả lớp sẽ thấy ở chuông thông báo.");
    fx.reset(); showForMode(fx, "off");
  });
  on("#ex-for", "change", e => { const s = sessionByKey(e.target.value); if (s) { $("#ex-c").value = s.c; $("#ex-c").dispatchEvent(new Event("change")); } });
  on("#ex-part", "change", e => { $("#ex-gio").value = slotStart(SLOTS.find(x => x.part === e.target.value)); });
  on("#ex-mode", "change", e => {
    showForMode($("#f-extra"), e.target.value);
    $("#ex-link").value = courseLink($("#ex-c").value).meet || "";
  });
  on("#ex-c", "change", () => { $("#ex-link").value = courseLink($("#ex-c").value).meet || ""; });
  on("#f-member", "submit", async e => {
    e.preventDefault();
    const email = $("#mb-email").value.trim().toLowerCase(), n = $("#mb-name").value.trim();
    if (!/^[^@\s]+@hv\.qnu\.edu\.vn$/.test(email)) { toast("Email phải có đuôi @hv.qnu.edu.vn."); return; }
    if (!n) { toast("Nhập tên gọi."); return; }
    const h = await sha256(email);
    if (memberName(h)) { toast("Email này đã có trong danh sách lớp."); return; }
    $("#mb-email").value = ""; $("#mb-name").value = "";
    $("#mb-email").blur(); $("#mb-name").blur();
    patch({ members: { [h]: { n, at: Date.now(), off: DEL } } }, "Đã thêm " + n + ". Bạn ấy đăng nhập được ngay.");
  });
  each("[data-del-member]", b => {
    const h = b.dataset.delMember, n = dispName(h);
    if (!confirm("Xóa " + n + " khỏi danh sách lớp? Người này sẽ không đăng nhập được nữa.")) return;
    /* Người trong danh sách gốc thì đánh dấu đã xóa, người admin thêm thì xóa hẳn */
    patch({ members: { [h]: ROSTER[h] ? { off: 1 } : DEL } }, "Đã xóa " + n);
  });
  $$("[data-goto-mat]").forEach(a => a.addEventListener("click", () => { gotoMat = a.dataset.gotoMat; }));
  if (tab === "tai-lieu" && gotoMat) {
    const el = $("#mat-" + gotoMat); gotoMat = "";
    if (el) { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); }
  }
}

/* ================= boot ================= */
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; renderSoon(); });
window.addEventListener("appinstalled", () => { installEvt = null; store.set("khdl-install-done", 1); toast("Đã cài lên màn hình chính"); renderSoon(); });
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(e => console.error(e));
let mvY = 0;
window.addEventListener("hashchange", e => {
  const was = (e.oldURL || "").split("#")[1] || ""; if (was === "phim") mvY = window.scrollY;
  focusDone = ""; DB.denied.delete("album"); Object.keys(SUB).forEach(c => DB.denied.delete(c));
  if (currentTab() !== "tai-lieu" && !route().focus) window.scrollTo(0, 0);
  render();
  if (currentTab() === "tim") $("#s-q").focus();
  /* Từ trang một phim quay lại danh sách: về đúng chỗ đang xem */
  if (was.startsWith("phim-") && location.hash === "#phim") window.scrollTo(0, mvY);
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") markChatRead(); });
/* Đóng trang khi đang ở Bảng tin: thử ghi luôn (nếu không kịp thì lần mở sau sẽ ghi) */
window.addEventListener("pagehide", () => { if (currentTab() === "bang-tin" && newsSeen.size && DB.mode === "firebase") { const p = {}; newsSeen.forEach(k => (p[k] = 1)); pmine({ rd: p }); } });
$("#dlg").addEventListener("close", () => setTimeout(flushPending, 0));
/* Mỗi phút kiểm tra: khi buổi học tiếp theo đổi (vừa học xong, hoặc vừa bắt đầu) hoặc sang ngày mới thì vẽ lại */
let lastSig = "";
const sig = () => { buildMov(); const n = nextSession(); return ymd(new Date()) + (n ? n.key + (n.at <= new Date() ? "L" : "") : "none"); };
setInterval(() => { if (!session.user) return; const s = sig(); if (s !== lastSig) { lastSig = s; renderSoon(); } }, 60 * 1000);
initData();
render();
lastSig = sig();
})();
