(function () {
"use strict";
const { SLOTS, C, ELECTIVES, PRESETS, SEM, ROSTER, ADMIN_HASH } = window.KHDL;

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const p2 = n => String(n).padStart(2, "0");
const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const ymd = dt => dt.getFullYear() + "-" + p2(dt.getMonth() + 1) + "-" + p2(dt.getDate());
const fmt = dt => p2(dt.getDate()) + "/" + p2(dt.getMonth() + 1) + "/" + dt.getFullYear();
const fmtShort = dt => p2(dt.getDate()) + "/" + p2(dt.getMonth() + 1);
const fmtTime = ms => { const d = new Date(ms); return fmt(d) + " " + p2(d.getHours()) + ":" + p2(d.getMinutes()); };
const addD = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const keyOf = (fri, i) => "d" + fri.replace(/-/g, "") + "s" + i;
const STARS = n => "★".repeat(n) + "☆".repeat(5 - n);
const safeUrl = u => /^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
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
const ICON = {
  bell: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

/* ================= data layer ================= */
/* STATE = dữ liệu chung do admin nhập. Chế độ Firebase: đồng bộ cho cả lớp. Chế độ thử: chỉ lưu trên máy này.
   overrides: đổi lịch từng buổi · materials: link tài liệu lẻ của từng môn · clinks: link Drive và link online của từng môn
   notices: thông báo · members: thành viên admin thêm, đổi tên hoặc xóa (khóa là mã băm email) */
const DEL = { __del: 1 };
let STATE = normState({});
let AV = {}; /* ảnh đại diện: mã băm email -> ảnh (data URL), mỗi người tự đổi ảnh của mình */
const DB = { mode: "demo", ref: null, avRef: null, auth: null, error: "", loaded: false };

function normState(s) {
  return {
    overrides: s.overrides || {},
    materials: s.materials || {},
    clinks: s.clinks || {},
    notices: Array.isArray(s.notices) ? s.notices : [],
    members: s.members || {}
  };
}
function deepMerge(t, p) {
  for (const k in p) {
    if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
    const v = p[k];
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
    o[k] = v && v.__del ? firebase.firestore.FieldValue.delete()
      : v && typeof v === "object" && !Array.isArray(v) ? toFs(v) : v;
  }
  return o;
}
async function patch(p, okMsg) {
  try {
    if (DB.mode === "firebase") await DB.ref.set(toFs(p), { merge: true });
    else { deepMerge(STATE, p); store.set("khdl-demo-state", STATE); render(); }
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) {
    console.error(e);
    toast(e && e.code === "permission-denied" ? "Không lưu được: bạn chưa đăng nhập admin." : "Không lưu được. Kiểm tra mạng rồi thử lại.");
    return false;
  }
}
const AV_OK = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
async function saveAvatar(h, img) {
  try {
    if (DB.mode === "firebase") {
      if (img) await DB.avRef.doc(h).set({ img, at: Date.now() });
      else await DB.avRef.doc(h).delete();
    } else {
      if (img) AV[h] = img; else delete AV[h];
      store.set("khdl-demo-avatars", AV); render();
    }
    toast(img ? "Đã đổi ảnh đại diện" : "Đã dùng lại chữ cái đầu");
  } catch (e) { console.error(e); toast("Không lưu được ảnh. Thử lại sau."); }
}

/* ================= members ================= */
/* Danh sách lớp = danh sách gốc trong data.js, cộng người admin thêm, trừ người admin xóa */
function memberName(h) {
  const m = STATE.members[h];
  if (m && m.off) return "";
  return (m && m.n) || ROSTER[h] || "";
}
function allMembers() {
  const hs = new Set(Object.keys(ROSTER).concat(Object.keys(STATE.members)));
  return Array.from(hs).filter(h => memberName(h))
    .map(h => ({ h, n: memberName(h), base: !!ROSTER[h] }))
    .sort((a, b) => a.n.localeCompare(b.n, "vi"));
}
const initials = n => Array.from(String(n || "?").replace(/\s+/g, "")).slice(0, 2).join("").toLocaleUpperCase("vi");
function avatarHTML(h, n, size) {
  const img = AV[h] && AV_OK.test(AV[h]) ? AV[h] : "";
  const hue = parseInt(String(h).slice(0, 4), 16) % 360 || 210;
  return '<span class="av" style="--s:' + (size || 32) + "px;--h:" + hue + '">'
    + (img ? '<img src="' + esc(img) + '" alt="">' : esc(initials(n))) + "</span>";
}

/* ================= session ================= */
/* realAdmin: đã đăng nhập admin thật · preview: admin đang bấm "xem như thành viên" */
const session = { user: store.get("khdl-user", null), realAdmin: false, preview: false };
const isAdmin = () => session.realAdmin && !session.preview;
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
        const fs = firebase.firestore();
        DB.ref = fs.collection("khdl").doc("state");
        DB.avRef = fs.collection("avatars");
        DB.ref.onSnapshot(snap => {
          STATE = normState(snap.exists ? snap.data() : {}); DB.error = ""; DB.loaded = true; markReady(); renderSoon();
        }, err => {
          console.error(err); markReady();
          DB.error = err.code === "permission-denied"
            ? "Không đọc được dữ liệu chung: Firestore chưa cấu hình quyền (Rules). Admin xem mục 2 trong README."
            : "Không tải được dữ liệu chung (" + err.code + ").";
          renderSoon();
        });
        DB.avRef.onSnapshot(qs => {
          const m = {}; qs.forEach(d => { const v = d.data(); if (v && typeof v.img === "string") m[d.id] = v.img; });
          AV = m; renderSoon();
        }, err => console.error(err));
        DB.auth.onAuthStateChanged(async u => {
          session.realAdmin = !!(u && u.email && (await sha256(u.email.toLowerCase())) === ADMIN_HASH);
          renderSoon();
        });
        return;
      } catch (e) { console.error(e); DB.error = "Cấu hình Firebase không hợp lệ."; DB.mode = "demo"; }
    }
  }
  STATE = normState(store.get("khdl-demo-state", {}));
  AV = store.get("khdl-demo-avatars", {});
  DB.loaded = true; markReady();
  session.realAdmin = !!store.get("khdl-demo-admin", false) && !!session.user && session.user.h === ADMIN_HASH;
}

/* ================= electives (per viewer) ================= */
let picks = store.get("khdl-electives-v3", PRESETS[0].ks).filter(k => C[k] && C[k].grp).slice(0, 5);
const ordered = () => picks.slice().sort((a, b) => C[a].rank - C[b].rank);
const resolveC = key => /^TC\d$/.test(key) ? (ordered()[+key[2] - 1] || null) : key;
const norm = cell => cell == null ? null : typeof cell === "string" ? { c: cell } : cell;
const semCourses = sem => sem.elective ? ordered() : sem.id === "hk4" ? ["thuctap", "dean"] : sem.courses;
const courseLink = k => (k && STATE.clinks[k]) || {};

/* ================= schedule model ================= */
function semOf(dateStr) {
  for (const s of SEM) if (dateStr >= s.start && dateStr <= s.end) return s;
  return SEM[SEM.length - 1];
}
function semRows(sem) {
  const rows = (sem.rows || []).slice();
  const have = new Set(rows.filter(r => r.type === "week").map(r => r.fri));
  for (const k in STATE.overrides) {
    const m = k.match(/^d(\d{4})(\d{2})(\d{2})s(\d)$/);
    if (!m) continue;
    const fri = m[1] + "-" + m[2] + "-" + m[3];
    if (have.has(fri) || semOf(fri).id !== sem.id) continue;
    have.add(fri);
    rows.push({ type: "week", fri, cells: [null, null, null, null, null, null], extra: true });
  }
  rows.sort((a, b) => (a.fri || a.from).localeCompare(b.fri || b.from));
  return rows;
}
function cellAt(row, i) {
  const base = norm(row.cells[i]);
  const key = keyOf(row.fri, i);
  const ov = STATE.overrides[key] || null;
  const sem = semOf(row.fri);
  const slot = SLOTS[i];
  const day = addD(pd(row.fri), slot.d);
  const s = { key, row, i, slot, sem, c: null, mode: null, hol: null, room: "", link: "", note: "", changed: !!ov, tc: null,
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
  }
  if (!s.c && !s.hol) return null;
  if (!s.mode) s.mode = "off";
  if (s.mode === "off" && !s.room && s.c) s.room = sem.status === "off" && C[s.c].room ? "Phòng " + C[s.c].room : "";
  /* Mỗi môn có một link học online dùng chung cho mọi buổi online của môn đó */
  if (s.mode === "on") s.link = safeUrl(courseLink(s.c).meet);
  /* Buổi đã qua giờ kết thúc: tô xám. Buổi học thật (trên lớp hoặc online) thì gắn nhãn "Đã học" */
  s.past = s.end <= new Date();
  s.done = !!s.c && (s.mode === "off" || s.mode === "on") && s.past;
  return s;
}
function allSessions() {
  const out = [];
  SEM.forEach(sem => semRows(sem).forEach(r => {
    if (r.type !== "week") return;
    for (let i = 0; i < 6; i++) { const s = cellAt(r, i); if (s) out.push(s); }
  }));
  return out.sort((a, b) => a.at - b.at);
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

/* ================= notices ================= */
const seenAt = () => store.get("khdl-notice-seen", 0);
const noticesSorted = () => STATE.notices.slice().sort((a, b) => (b.at || 0) - (a.at || 0));
const unseenCount = () => STATE.notices.filter(n => (n.at || 0) > seenAt()).length;
let popupDone = false;

/* ================= routing ================= */
const TABS = [
  { id: "tuan", n: "2 tuần tới" },
  { id: "hk1", n: "Học kỳ 1" }, { id: "hk2", n: "Học kỳ 2" }, { id: "hk3", n: "Học kỳ 3" }, { id: "hk4", n: "Học kỳ 4" },
  { id: "tai-lieu", n: "Tài liệu" },
  { id: "thanh-vien", n: "Thành viên" },
  { id: "so-do", n: "Sơ đồ trường" },
  { id: "quan-ly", n: "Quản lý", admin: true }
];
function currentTab() {
  const h = (location.hash || "").slice(1);
  const t = TABS.find(x => x.id === h && (!x.admin || isAdmin()));
  return t ? t.id : "tuan";
}

/* ================= render ================= */
let pending = false;
function isEditing() {
  const a = document.activeElement;
  return ($("#dlg") && $("#dlg").open) || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox");
}
function renderSoon() { if (isEditing()) pending = true; else render(); }
function flushPending() { if (pending && !isEditing()) { pending = false; render(); } }
document.addEventListener("focusout", () => setTimeout(flushPending, 50));

function render() {
  const app = $("#app");
  if (!session.user) { if (!$("#login-form")) { app.innerHTML = loginHTML(); bindLogin(); } return; }
  /* Người bị admin xóa khỏi danh sách lớp thì tự đăng xuất */
  if (DB.loaded && !memberName(session.user.h)) { logout(); return; }
  const tab = currentTab();
  const list = allSessions();
  const next = nextSession(list);
  let html = topHTML() + nextHTML(next) + tabsHTML(tab);
  html += '<section class="panel" id="panel">';
  if (tab === "tuan") html += agendaHTML(list, next);
  else if (tab === "tai-lieu") html += materialsHTML();
  else if (tab === "thanh-vien") html += membersHTML();
  else if (tab === "so-do") html += mapHTML();
  else if (tab === "quan-ly") html += adminHTML();
  else html += semHTML(SEM.find(s => s.id === tab), next);
  html += "</section>" + footHTML();
  app.innerHTML = html;
  bindMain(tab);
  /* Lần đầu vào trang mà có thông báo chưa đọc thì bật lên cho thấy */
  if (!popupDone && DB.loaded && unseenCount() > 0 && !isEditing()) { popupDone = true; openNotices(); }
}

/* ---------- login ---------- */
function loginHTML() {
  return '<div class="login card">'
    + '<div><div class="eyebrow">Cao học Khoa học Dữ liệu · ĐH Quy Nhơn</div><h1>Lịch học của lớp</h1></div>'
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
        catch (ex) { console.error(ex); err("Sai mật khẩu admin, hoặc chưa tạo tài khoản admin trên Firebase (xem README)."); return; }
      } else {
        if (pw !== "123456") { err("Sai mật khẩu admin."); return; }
        store.set("khdl-demo-admin", true); session.realAdmin = true;
      }
    }
    session.user = { h, name: memberName(h) };
    session.preview = false;
    store.set("khdl-user", session.user);
    store.set("khdl-last-email", email);
    $("#app").innerHTML = "";
    render();
  });
  /* Đã nhớ email lần trước thì chỉ cần bấm nút */
  if ($("#lg-email").value) $("#lg-go").focus(); else $("#lg-email").focus();
}
async function logout() {
  store.del("khdl-user"); store.del("khdl-demo-admin");
  if (DB.mode === "firebase" && DB.auth.currentUser) { try { await DB.auth.signOut(); } catch (e) {} }
  session.user = null; session.realAdmin = false; session.preview = false;
  $("#app").innerHTML = ""; history.replaceState(null, "", location.pathname); render();
}

/* ---------- chrome ---------- */
function topHTML() {
  const me = session.user, n = memberName(me.h) || me.name;
  const unseen = unseenCount();
  let roleBtn = "";
  if (session.realAdmin && !session.preview) roleBtn = '<button type="button" id="preview-on" title="Xem trang giống như các bạn trong lớp đang thấy">Xem như thành viên</button>';
  else if (session.realAdmin && session.preview) roleBtn = '<span class="tag self">Đang xem như thành viên</span><button type="button" class="primary" id="preview-off">Trở về admin</button>';
  else if (me.h === ADMIN_HASH) roleBtn = '<button type="button" class="link-btn" id="to-admin">Đăng nhập admin</button>';
  return '<header class="top"><div><div class="eyebrow">Cao học Khoa học Dữ liệu · ĐH Quy Nhơn · 8460108</div><h1>Lịch học của lớp</h1></div>'
    + '<div class="who">'
    + '<button type="button" class="bell" id="bell" aria-label="Thông báo' + (unseen ? ", " + unseen + " chưa đọc" : "") + '">' + ICON.bell
    + (unseen ? '<span class="badge">' + unseen + "</span>" : "") + "</button>"
    + '<button type="button" class="me" id="me-av" title="Đổi ảnh đại diện">' + avatarHTML(me.h, n, 32) + "<span>" + esc(n) + "</span></button>"
    + (isAdmin() ? '<span class="tag admin">Admin</span>' : "")
    + roleBtn
    + '<button type="button" id="logout">Đăng xuất</button></div></header>'
    + (DB.error ? '<p class="demo">' + esc(DB.error) + "</p>" : "")
    + (DB.mode === "demo" ? '<p class="demo">Chế độ thử: dữ liệu chỉ lưu trên máy này. Làm theo README để cả lớp thấy cùng một lịch.</p>' : "");
}
function nextHTML(n) {
  if (!n) return '<div class="next"><span class="eyebrow">Buổi học tiếp theo</span><span>Không còn buổi học nào trên lớp. Giờ là giai đoạn thực tập và đề án.</span></div>';
  const live = n.at <= new Date();
  return '<div class="next"><span class="eyebrow">' + (live ? "Đang diễn ra" : "Buổi học tiếp theo") + "</span><b>" + esc(C[n.c].n) + "</b>"
    + "<span>" + n.slot.day + " " + fmt(n.at) + " · " + n.slot.part.toLowerCase() + " " + n.slot.time + "</span>"
    + '<span class="tag ' + MODE_TAG[n.mode] + '">' + MODE_LABEL[n.mode] + "</span>"
    + (n.mode === "off" ? "<span>" + whereHTML(n) + "</span>" : "")
    + (n.changed ? '<span class="tag chg">Đã đổi</span>' : "")
    + (n.sem.status === "est" ? '<span class="tag est">Dự kiến</span>' : "")
    + onlineHTML(n, true) + (n.note ? '<span class="muted" style="flex-basis:100%">' + esc(n.note) + "</span>" : "") + "</div>";
}
function tabsHTML(tab) {
  return '<nav class="tabs" aria-label="Chọn mục">' + TABS.filter(t => !t.admin || isAdmin())
    .map(t => '<a href="#' + t.id + '"' + (t.id === tab ? ' aria-current="page"' : "") + ">" + t.n + "</a>").join("") + "</nav>";
}
function footHTML() {
  return '<div class="notes"><p>HK1 theo thời khóa biểu chính thức. HK2–HK4 là lịch dự kiến, xếp theo kế hoạch đào tạo (Quyết định 2016/QĐ-ĐHQN) và nhịp học của HK1. Thay đổi lịch do admin cập nhật theo thông báo của giảng viên.</p>'
    + "<p>Môn tự chọn bạn tích ở HK3 chỉ lưu trên trình duyệt của bạn. Độ khó ★ là đánh giá tham khảo.</p></div>";
}

/* ---------- notices ---------- */
function noticeItem(n, canDel) {
  const fresh = (n.at || 0) > seenAt();
  return '<div class="notice' + (fresh ? " fresh" : "") + '"><span class="ni">' + ICON.bell + "</span><div><p>" + esc(n.text) + "</p><time>"
    + (n.at ? fmtTime(n.at) : "") + "</time>" + (fresh ? ' <span class="tag chg">Mới</span>' : "") + "</div>"
    + (canDel ? '<button type="button" class="x" data-del-notice="' + esc(n.id) + '" aria-label="Xóa thông báo">×</button>' : "") + "</div>";
}
function noticesHTML(limit, canDel) {
  const ns = noticesSorted().slice(0, limit || 99);
  if (!ns.length) return "";
  return '<div class="notices">' + ns.map(n => noticeItem(n, canDel)).join("") + "</div>";
}
function openNotices() {
  const dlg = $("#dlg"); if (dlg.open) return;
  const ns = noticesSorted();
  dlg.innerHTML = '<div class="dlg-body"><div class="spread"><h3>Thông báo của lớp</h3><button type="button" class="x big" id="nd-close" aria-label="Đóng">' + ICON.x + "</button></div>"
    + (ns.length ? noticesHTML(99, false) : '<p class="muted">Chưa có thông báo nào.</p>')
    + '<div><button type="button" class="primary" id="nd-ok">Đã xem</button></div></div>';
  dlg.showModal();
  const close = () => dlg.close();
  $("#nd-close").addEventListener("click", close);
  $("#nd-ok").addEventListener("click", close);
  $("#nd-ok").focus();
  dlg.addEventListener("close", () => {
    const top = ns[0]; if (top && (top.at || 0) > seenAt()) store.set("khdl-notice-seen", top.at);
    pending = false; render();
  }, { once: true });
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
  const L = courseLink(s.c);
  const nMat = s.c ? (STATE.materials[s.c] || []).length + (safeUrl(L.drive) ? 1 : 0) : 0;
  const mat = nMat ? '<a href="#tai-lieu" data-goto-mat="' + s.c + '">Tài liệu</a>' : "";
  const edit = isAdmin() && s.c ? '<button type="button" class="link-btn" data-edit="' + s.key + '">Sửa</button>' : "";
  const on = onlineHTML(s, false);
  const name = s.c ? C[s.c].n : s.hol;
  return '<div class="sess ' + s.mode + (s.c ? "" : " holi") + (s.past ? " done" : "") + (isNext ? " is-next" : "") + '" style="--h:' + (s.c ? C[s.c].h : 45) + '">'
    + '<div class="st"><span>' + s.slot.day + " " + fmtShort(s.at) + " · " + s.slot.part + " " + s.slot.time + "</span>"
    + (s.done ? doneTag : '<span class="tag ' + MODE_TAG[s.mode] + '">' + MODE_LABEL[s.mode] + "</span>")
    + (s.changed && !s.past ? '<span class="tag chg">Đã đổi</span>' : "") + "</div>"
    + '<div class="sn">' + esc(name) + "</div>"
    + (s.mode === "off" && !s.past ? '<div class="st">' + whereHTML(s) + "</div>" : "")
    + (s.note && !s.past ? '<div class="note">' + esc(s.note) + "</div>" : "")
    + ((on || mat || edit) ? '<div class="acts">' + on + mat + edit + "</div>" : "") + "</div>";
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
  const slots = Array.from(new Set(weeks.flatMap(w => w.ss.map(s => s.i)))).sort((a, b) => a - b);
  const rowsN = Math.max(slots.length, 1);
  const cols = weeks.map(w => {
    const allOff = w.ss.length && w.ss.every(s => !isClass(s));
    const head = '<div class="wh"><h3>' + (w.idx === 0 ? "Cuối tuần này" : "Cuối tuần sau") + "<small>" + fmtShort(w.fri) + " – " + fmt(w.sun) + "</small></h3>"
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
  return '<h2>Lịch 2 tuần tới</h2>' + noticesHTML(3, false) + '<div class="weeks">' + cols + "</div>" + later;
}

/* ---------- semester ---------- */
function semHTML(sem, next) {
  let html = '<div class="spread"><div><h2>' + sem.k + ' <span class="tag ' + sem.status + '">' + (sem.status === "off" ? "Chính thức" : "Dự kiến") + "</span></h2>"
    + '<div class="sub">' + sem.range + "</div></div></div>";
  if (isAdmin()) html += '<p class="sub">Admin: bấm vào một ô để đổi online, nghỉ hoặc ghi chú. Bấm ô trống để thêm buổi học bù.</p>';
  if (sem.milestones) html += timelineHTML(sem);
  if (sem.elective) html += pickerHTML();
  const rows = semRows(sem);
  if (rows.length) html += legendHTML(sem, rows) + tableHTML(sem, rows, next);
  return html;
}
function legendHTML(sem, rows) {
  const keys = sem.elective ? ordered() : sem.courses.slice();
  const ss = [];
  rows.forEach(r => { if (r.type === "week") for (let i = 0; i < 6; i++) { const s = cellAt(r, i); if (s && s.c) ss.push(s); } });
  ss.forEach(s => { if (!keys.includes(s.c)) keys.push(s.c); });
  const tcOf = k => { const i = ordered().indexOf(k); return sem.elective && i >= 0 ? "TC" + (i + 1) + " · " : ""; };
  return '<div class="legend">' + keys.map(k => {
    const c = C[k];
    const mine = ss.filter(s => s.c === k);
    const cls = mine.filter(isClass), n = cls.length, o = mine.filter(s => s.mode === "on").length;
    const d = cls.filter(s => s.done).length;
    const finished = n > 0 && d === n;
    const meta = [c.gv || (sem.status === "off" ? "" : "Giảng viên: chờ thông báo"), (d && !finished ? "đã học " + d + "/" : "") + n + " buổi" + (o ? " (" + o + " online)" : ""), "3 TC", "Độ khó " + STARS(c.dif)].filter(Boolean).join(" · ");
    return '<div class="lg' + (finished ? " done" : "") + '" style="--h:' + c.h + '"><span class="dot"></span><span class="n">' + tcOf(k) + esc(c.n) + (finished ? ' <span class="tag done">✓ Đã học xong</span>' : "") + '</span><span class="m">' + esc(meta) + (c.desc ? "<br>" + esc(c.desc) : "")
      + '<br><a href="#tai-lieu" data-goto-mat="' + k + '">Tài liệu và link học</a></span></div>';
  }).join("") + "</div>";
}
function tableHTML(sem, rows, next) {
  const head = "<thead><tr><th>Từ ngày đến ngày</th>" + SLOTS.map(s => "<th>" + s.day + " · " + s.part + "<small>" + s.time + "</small></th>").join("") + "</tr></thead>";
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
      return '<td class="cell ' + (s.mode === "cancel" ? "cancel" : "") + (s.past ? " done" : "") + (isNext ? " next-slot" : "") + edc + '" style="--h:' + co.h + '"' + ed + ">"
        + '<div class="cn">' + esc(co.n) + "</div>"
        + (s.tc ? '<div class="cm">' + s.tc + "</div>" : "")
        + (tags ? '<div class="cm">' + tags + "</div>" : "")
        + (s.mode === "off" && s.room && !s.past ? '<div class="cm">' + esc(s.room) + "</div>" : "")
        + (s.note && !s.past ? '<div class="cm">' + esc(s.note) + "</div>" : "") + "</td>";
    }).join("");
    return "<tr" + (isNow ? ' class="is-now"' : "") + '><td class="date">' + fmt(fri) + " –<br>" + fmt(addD(fri, 2)) + (r.extra ? '<br><span class="tag chg">Học bù</span>' : "") + "</td>" + tds + "</tr>";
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
  return '<div class="picker card"><div class="spread"><h3>Chọn 5 môn tự chọn (15 TC)</h3><span class="count' + (picks.length === 5 ? " full" : "") + '">Đã chọn ' + picks.length + "/5</span></div>"
    + '<div class="presets"><span class="muted" style="font-size:.82rem">Bộ gợi ý:</span>' + PRESETS.map(p => '<button type="button" class="preset" id="pr-' + p.id + '" data-p="' + p.id + '" aria-pressed="' + same(p.ks, picks) + '">' + esc(p.n) + "</button>").join("")
    + '<button type="button" class="preset" id="pr-clear" data-p="">Bỏ chọn hết</button></div>'
    + (active ? '<p class="preset-why"><b>' + esc(active.n) + ":</b> " + esc(active.why) + "</p>" : '<p class="preset-why">Bạn đang dùng bộ môn tự chọn của riêng mình.</p>')
    + '<p class="sub" style="margin:0">Các môn xếp theo thứ tự nên học. Trang tự xếp các môn bạn chọn vào ô TC1 đến TC5 theo thứ tự này. Lựa chọn chỉ lưu trên trình duyệt của bạn.</p>'
    + '<div class="opts">' + ELECTIVES.map(([k, n, g, dif, h, why]) => {
      const idx = ord.indexOf(k), chk = idx >= 0, dis = !chk && picks.length >= 5;
      return '<label class="opt" style="--h:' + h + '" for="el-' + k + '"><input type="checkbox" id="el-' + k + '" data-k="' + k + '"' + (chk ? " checked" : "") + (dis ? " disabled" : "") + '><span><span class="rank">' + C[k].rank + ".</span> " + esc(n) + (chk ? '<span class="slot">TC' + (idx + 1) + "</span>" : "") + '<br><span class="grp">' + g + " · " + STARS(dif) + '</span><br><span class="grp">' + esc(why) + "</span></span></label>";
    }).join("") + "</div></div>";
}

/* ---------- materials ---------- */
function materialsHTML() {
  const admin = isAdmin();
  let html = '<h2>Tài liệu và link học</h2>';
  html += '<p class="sub">Mỗi môn có một thư mục Google Drive và một link học online. Bấm vào tên tài liệu để xem hoặc tải về.'
    + (admin ? " Admin: bấm <b>Sửa link của môn</b> trong từng thẻ để dán link Drive và link Meet." : "") + "</p>";
  if (admin) html += addMatFormHTML();
  SEM.forEach(sem => {
    const keys = semCourses(sem);
    const extra = sem.elective ? Object.keys(STATE.materials).concat(Object.keys(STATE.clinks)).filter((k, i, a) => a.indexOf(k) === i && C[k] && C[k].grp && !keys.includes(k)) : [];
    const all = keys.concat(extra);
    if (!all.length) return;
    html += "<h3>" + sem.k + '</h3><div class="mats">' + all.map(k => matCard(k, sem, admin)).join("") + "</div>";
  });
  return html;
}
function matCard(k, sem, admin) {
  const items = STATE.materials[k] || [];
  const L = courseLink(k), drive = safeUrl(L.drive), meet = safeUrl(L.meet);
  if (!items.length && !drive && !meet && !admin && sem.status !== "off" && !sem.elective) return "";
  return '<div class="mat" id="mat-' + k + '" tabindex="-1" style="--h:' + C[k].h + '"><b>' + esc(C[k].n) + "</b>"
    + ((drive || meet) ? '<div class="row">'
      + (drive ? '<a class="btn primary sm" href="' + esc(drive) + '" target="_blank" rel="noopener">Thư mục Drive của môn</a>' : "")
      + (meet ? '<a class="btn sm on-btn" href="' + esc(meet) + '" target="_blank" rel="noopener">Link học online</a>' : "") + "</div>" : "")
    + (items.length ? "<ul>" + items.map(it => "<li><span><a href=\"" + esc(safeUrl(it.u)) + '" target="_blank" rel="noopener">' + esc(it.t || it.u) + "</a>"
      + "<small>" + (it.at ? "Thêm ngày " + fmt(new Date(it.at)) : "") + "</small></span>"
      + (admin ? '<button type="button" class="x" data-del-mat="' + k + "|" + esc(it.id) + '" aria-label="Xóa tài liệu">×</button>' : "") + "</li>").join("") + "</ul>"
      : !drive ? '<span class="muted" style="font-size:.85rem">Chưa có tài liệu.</span>' : "")
    + (admin ? '<details class="mat-admin"><summary>Sửa link của môn</summary><form class="panel" data-clink="' + k + '">'
      + '<label class="f" for="cd-' + k + '">Thư mục Google Drive của môn<input type="url" id="cd-' + k + '" value="' + esc(L.drive || "") + '" placeholder="https://drive.google.com/drive/folders/..."></label>'
      + '<label class="f" for="cm-' + k + '">Link học online (Google Meet) của môn<input type="url" id="cm-' + k + '" value="' + esc(L.meet || "") + '" placeholder="https://meet.google.com/..."></label>'
      + '<div><button type="submit" class="primary">Lưu link</button></div></form>'
      + '<form class="add" data-add-mat="' + k + '"><input type="text" id="mt-' + k + '" placeholder="Tên tài liệu lẻ" aria-label="Tên tài liệu"><input type="url" id="mu-' + k + '" placeholder="https://..." aria-label="Link tài liệu" required><button type="submit">Thêm</button></form></details>' : "")
    + "</div>";
}
/* Form thêm nhanh tài liệu lẻ: chọn môn, dán tên và link */
function addMatFormHTML() {
  return '<div class="card"><form id="f-mat" class="panel"><h3>Thêm tài liệu lẻ cho môn học</h3><div class="grid-form">'
    + '<label class="f" for="fm-c">Môn<select id="fm-c">' + courseOptions(currentCourse(), false) + "</select></label>"
    + '<label class="f" for="fm-t">Tên tài liệu<input type="text" id="fm-t" placeholder="Ví dụ: Slide chương 1"></label>'
    + '<label class="f" for="fm-u">Link<input type="url" id="fm-u" placeholder="https://drive.google.com/..." required></label>'
    + '</div><div><button class="primary" type="submit">Thêm tài liệu</button></div></form></div>';
}
function currentCourse() { const n = nextSession(); return n ? n.c : ""; }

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
function membersHTML() {
  const admin = isAdmin(), me = session.user.h;
  const list = allMembers();
  let html = '<div class="spread"><h2>Thành viên lớp</h2><span class="muted">' + list.length + " người</span></div>"
    + '<p class="sub">Bấm vào ảnh của bạn (ở đây hoặc góc trên) để đổi ảnh đại diện. Chưa có ảnh thì hiện 2 chữ cái đầu của tên.</p>';
  if (admin) html += '<div class="card"><form id="f-member" class="panel"><h3>Thêm thành viên</h3>'
    + '<p class="sub" style="margin:0">Người mới đăng nhập được ngay. Trang chỉ lưu mã băm của email, không lưu email.</p><div class="grid-form">'
    + '<label class="f" for="mb-email">Email trường<input type="email" id="mb-email" placeholder="ten82925480xx@hv.qnu.edu.vn" required></label>'
    + '<label class="f" for="mb-name">Tên gọi<input type="text" id="mb-name" placeholder="Ví dụ: Minh" required></label>'
    + '</div><div><button class="primary" type="submit">Thêm thành viên</button></div></form></div>';
  html += '<div class="people">' + list.map(m => {
    const self = m.h === me;
    return '<div class="person">'
      + (self ? '<button type="button" class="av-btn" data-avatar title="Đổi ảnh đại diện">' + avatarHTML(m.h, m.n, 48) + "</button>" : avatarHTML(m.h, m.n, 48))
      + '<div class="pn"><b>' + esc(m.n) + "</b>"
      + (self ? ' <span class="tag offl">Bạn</span>' : "") + (m.h === ADMIN_HASH ? ' <span class="tag admin">Admin</span>' : "")
      + (admin ? '<div class="row pa"><button type="button" class="link-btn" data-edit-member="' + m.h + '">Sửa tên</button>'
        + (m.h !== ADMIN_HASH ? '<button type="button" class="link-btn danger" data-del-member="' + m.h + '">Xóa</button>' : "") + "</div>" : "")
      + "</div></div>";
  }).join("") + "</div>";
  return html;
}
function openMemberEditor(h) {
  const dlg = $("#dlg"), n = memberName(h);
  dlg.innerHTML = '<form method="dialog" id="f-mname"><h3>Sửa tên thành viên</h3>'
    + '<div class="row">' + avatarHTML(h, n, 48) + '<label class="f" for="mn-name" style="flex:1">Tên gọi<input type="text" id="mn-name" value="' + esc(n) + '" required></label></div>'
    + '<p class="sub" style="margin:0">Muốn đổi email: xóa người này rồi thêm lại bằng email mới.</p>'
    + '<div class="row"><button class="primary" type="submit">Lưu</button><button type="button" id="mn-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#mn-close").addEventListener("click", () => dlg.close());
  $("#f-mname").addEventListener("submit", e => {
    e.preventDefault();
    const v = $("#mn-name").value.trim(); if (!v) { toast("Nhập tên gọi."); return; }
    dlg.close();
    patch({ members: { [h]: { n: v } } }, "Đã đổi tên thành " + v);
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
function openAvatar() {
  const dlg = $("#dlg"), h = session.user.h, n = memberName(h) || session.user.name;
  let picked = null;
  dlg.innerHTML = '<form method="dialog" id="f-av"><h3>Ảnh đại diện</h3>'
    + '<div class="row"><span id="av-prev">' + avatarHTML(h, n, 80) + "</span>"
    + '<label class="f" for="av-file" style="flex:1">Chọn ảnh từ máy hoặc điện thoại<input type="file" id="av-file" accept="image/*"></label></div>'
    + '<p class="sub" style="margin:0">Ảnh được cắt vuông và thu nhỏ trước khi lưu. Cả lớp sẽ thấy ảnh này.</p>'
    + '<div class="row"><button class="primary" type="submit" id="av-save" disabled>Lưu ảnh</button>'
    + (AV[h] ? '<button type="button" id="av-clear">Dùng chữ cái đầu</button>' : "")
    + '<button type="button" id="av-close">Đóng</button></div></form>';
  dlg.showModal();
  $("#av-close").addEventListener("click", () => dlg.close());
  const clr = $("#av-clear");
  if (clr) clr.addEventListener("click", () => { dlg.close(); saveAvatar(h, null); });
  $("#av-file").addEventListener("change", async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      picked = await shrinkImage(f);
      $("#av-prev").innerHTML = '<span class="av" style="--s:80px"><img src="' + esc(picked) + '" alt=""></span>';
      $("#av-save").disabled = false;
    } catch (ex) { toast("Không đọc được ảnh này. Thử ảnh JPG hoặc PNG khác."); }
  });
  $("#f-av").addEventListener("submit", e => {
    e.preventDefault(); if (!picked) return;
    dlg.close(); saveAvatar(h, picked);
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
  return '<h2>Quản lý lớp</h2>'
    + '<div class="card"><form id="f-notice" class="panel"><h3>Đăng thông báo</h3>'
    + '<label class="f" for="nt-text">Nội dung. Cả lớp sẽ thấy thông báo bật lên khi mở trang, và chuông có số đỏ.<textarea id="nt-text" placeholder="Ví dụ: Cô báo chiều thứ 7 (09/01) học online, chủ nhật nghỉ."></textarea></label>'
    + '<div><button class="primary" type="submit">Đăng thông báo</button></div></form></div>'
    + noticesHTML(99, true)
    + addMatFormHTML()
    + '<div class="card"><form id="f-extra" class="panel"><h3>Thêm buổi học bù</h3>'
    + '<p class="sub" style="margin:0">Chỉ hỗ trợ các buổi trong lịch cuối tuần: tối thứ 6, sáng, chiều, tối thứ 7, sáng, chiều chủ nhật.</p><div class="grid-form">'
    + '<label class="f" for="ex-date">Ngày<input type="date" id="ex-date" required></label>'
    + '<label class="f" for="ex-part">Buổi<select id="ex-part"><option value="Sáng">Sáng</option><option value="Chiều">Chiều</option><option value="Tối">Tối</option></select></label>'
    + '<label class="f" for="ex-c">Môn<select id="ex-c">' + courseOptions("", false) + "</select></label>"
    + '<label class="f" for="ex-mode">Hình thức<select id="ex-mode"><option value="off">Trên lớp</option><option value="on">Online</option></select></label>'
    + '<label class="f" for="ex-room" data-for-mode="off">Phòng<input type="text" id="ex-room" placeholder="A7.309"></label>'
    + '<label class="f" for="ex-link" data-for-mode="on" hidden>Link online của môn<input type="url" id="ex-link" placeholder="https://meet.google.com/..."></label>'
    + '<label class="f" for="ex-note">Ghi chú<input type="text" id="ex-note" placeholder="Học bù buổi 09/01"></label>'
    + '</div><div><button class="primary" type="submit">Thêm buổi</button></div></form></div>'
    + '<div class="card"><h3>Việc khác</h3><ul class="rooms">'
    + '<li><b>Đổi lịch từng buổi:</b> vào tab học kỳ rồi bấm vào ô, hoặc bấm Sửa ở tab "2 tuần tới".</li>'
    + '<li><b>Link Drive và link Meet của từng môn:</b> tab Tài liệu → Sửa link của môn.</li>'
    + '<li><b>Thêm, sửa, xóa thành viên:</b> tab Thành viên.</li>'
    + '<li><b>Xem trang như các bạn thấy:</b> nút "Xem như thành viên" ở góc trên.</li></ul></div>';
}

/* ---------- edit dialog ---------- */
function findRowByFri(fri) {
  const sem = semOf(fri);
  return semRows(sem).find(r => r.type === "week" && r.fri === fri) || { type: "week", fri, cells: [null, null, null, null, null, null], extra: true };
}
function openEditor(key) {
  const m = key.match(/^d(\d{4})(\d{2})(\d{2})s(\d)$/); if (!m) return;
  const fri = m[1] + "-" + m[2] + "-" + m[3], i = +m[4];
  const row = findRowByFri(fri);
  const s = cellAt(row, i);
  if (s && s.hol && !s.c) return; /* ngày lễ không sửa */
  const ov = STATE.overrides[key] || {};
  const slot = SLOTS[i];
  const day = addD(pd(fri), slot.d);
  const mode = (s && s.mode) || "off";
  const dlg = $("#dlg");
  const effC = () => $("#ed-c").value || (s && s.c) || "";
  dlg.innerHTML = '<form method="dialog" id="f-edit"><div><div class="eyebrow">' + slot.day + " " + fmt(day) + " · " + slot.part + " " + slot.time + "</div>"
    + "<h3>" + (s && s.c ? esc(C[s.c].n) : "Buổi trống: thêm buổi học bù") + "</h3></div>"
    + '<label class="f" for="ed-c">Môn<select id="ed-c">' + courseOptions(ov.c || "", !!(s && s.c)) + "</select></label>"
    + '<fieldset class="modes" style="border:0;padding:0;margin:0"><legend class="eyebrow" style="margin-bottom:6px">Hình thức</legend>'
    + ["off", "on", "cancel", "self"].map(md => '<label for="ed-m-' + md + '"><input type="radio" name="ed-m" id="ed-m-' + md + '" value="' + md + '"' + (md === mode ? " checked" : "") + ">" + MODE_LABEL[md] + "</label>").join("") + "</fieldset>"
    + '<label class="f" for="ed-room" data-for-mode="off"' + (mode === "off" ? "" : " hidden") + '>Phòng<input type="text" id="ed-room" value="' + esc(ov.room || "") + '" placeholder="' + esc(s && s.room ? s.room : "A7.309") + '"></label>'
    + '<label class="f" for="ed-link" data-for-mode="on"' + (mode === "on" ? "" : " hidden") + '><span>Link học online của môn <span id="ed-link-c"></span></span><input type="url" id="ed-link" placeholder="https://meet.google.com/..."><span class="hint-s">Dùng chung cho mọi buổi online của môn này. Đổi ở đây thì các buổi khác của môn cũng đổi theo.</span></label>'
    + '<label class="f" for="ed-note">Ghi chú cho cả lớp<input type="text" id="ed-note" value="' + esc(ov.note || "") + '" placeholder="Ví dụ: Thầy bận, học bù sau"></label>'
    + '<label class="row" for="ed-all" style="font-size:.88rem"><input type="checkbox" id="ed-all"> Áp dụng hình thức và ghi chú này cho cả cuối tuần ' + fmtShort(pd(fri)) + " – " + fmt(addD(pd(fri), 2)) + "</label>"
    + '<div class="row"><button class="primary" type="submit" id="ed-save">Lưu</button>'
    + (STATE.overrides[key] ? '<button type="button" id="ed-reset">Khôi phục lịch gốc</button>' : "")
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
  if (reset) reset.addEventListener("click", async () => { dlg.close(); await patch({ overrides: { [key]: DEL } }, "Đã khôi phục lịch gốc"); });
  $("#f-edit").addEventListener("submit", async e => {
    e.preventDefault();
    const c = $("#ed-c").value, cc = effC();
    const md = (dlg.querySelector('input[name="ed-m"]:checked') || {}).value || "off";
    /* Phòng chỉ lưu khi học trên lớp. Link chỉ lưu khi học online, và lưu vào môn */
    const room = md === "off" ? $("#ed-room").value.trim() : "";
    const link = md === "on" ? $("#ed-link").value.trim() : "";
    const note = $("#ed-note").value.trim();
    if (link && !safeUrl(link)) { toast("Link phải bắt đầu bằng https://"); return; }
    if (!(s && s.c) && !c && md !== "cancel") { toast("Chọn môn cho buổi học bù."); return; }
    const p = { overrides: { [key]: { c: c || DEL, mode: md, room: room || DEL, note: note || DEL, link: DEL } } };
    if (md === "on" && cc && link !== (courseLink(cc).meet || "")) p.clinks = { [cc]: { meet: link || DEL } };
    if ($("#ed-all").checked) {
      for (let j = 0; j < 6; j++) {
        if (j === i) continue;
        const sj = cellAt(row, j);
        if (!sj || !sj.c) continue;
        const k2 = keyOf(fri, j);
        const prev = STATE.overrides[k2] || {};
        p.overrides[k2] = { mode: md, note: note || DEL, c: prev.c || DEL, room: md === "off" && prev.room ? prev.room : DEL };
      }
    }
    dlg.close();
    await patch(p, "Đã lưu. Cả lớp sẽ thấy thay đổi.");
  });
}

let gotoMat = "";
/* Hiện ô nhập theo hình thức học: phòng cho trên lớp, link cho online */
function showForMode(scope, md) {
  $$("[data-for-mode]", scope).forEach(el => { el.hidden = el.dataset.forMode !== md; });
}

/* ---------- bindings ---------- */
function bindMain(tab) {
  const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
  on("#logout", "click", logout);
  on("#bell", "click", openNotices);
  on("#me-av", "click", openAvatar);
  on("#preview-on", "click", () => { session.preview = true; if (currentTab() !== (location.hash || "").slice(1)) location.hash = "tuan"; render(); toast("Đang xem như thành viên. Bấm \"Trở về admin\" để sửa lịch."); });
  on("#preview-off", "click", () => { session.preview = false; render(); });
  on("#to-admin", "click", () => { store.del("khdl-user"); session.user = null; $("#app").innerHTML = ""; render(); });
  on("#map-open", "click", () => openLightbox("so_do_lop_hoc.jpg", "Sơ đồ các tòa giảng đường ĐH Quy Nhơn"));
  $$("[data-avatar]").forEach(b => b.addEventListener("click", openAvatar));
  $$("[data-edit]").forEach(el => {
    const go = () => openEditor(el.dataset.edit);
    el.addEventListener("click", go);
    if (el.tagName === "TD") el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });
  $$("[data-del-notice]").forEach(b => b.addEventListener("click", () => {
    patch({ notices: STATE.notices.filter(n => n.id !== b.dataset.delNotice) }, "Đã xóa thông báo");
  }));
  $$("[data-del-mat]").forEach(b => b.addEventListener("click", () => {
    const [k, id] = b.dataset.delMat.split("|");
    patch({ materials: { [k]: (STATE.materials[k] || []).filter(it => it.id !== id) } }, "Đã xóa tài liệu");
  }));
  const addMat = (k, t, u) => patch({ materials: { [k]: (STATE.materials[k] || []).concat([{ id: uid(), t: t || u, u, at: Date.now() }]) } }, "Đã thêm tài liệu cho " + C[k].n);
  $$("[data-add-mat]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const k = f.dataset.addMat;
    const u = safeUrl($("#mu-" + k).value), t = $("#mt-" + k).value.trim();
    if (!u) { toast("Dán link bắt đầu bằng https://"); return; }
    $("#mu-" + k).blur(); $("#mt-" + k).blur();
    addMat(k, t, u);
  }));
  $$("[data-clink]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const k = f.dataset.clink, d = $("#cd-" + k).value.trim(), m = $("#cm-" + k).value.trim();
    if ((d && !safeUrl(d)) || (m && !safeUrl(m))) { toast("Link phải bắt đầu bằng https://"); return; }
    $("#cd-" + k).blur(); $("#cm-" + k).blur();
    patch({ clinks: { [k]: { drive: d || DEL, meet: m || DEL } } }, "Đã lưu link của " + C[k].n);
  }));
  on("#f-mat", "submit", e => {
    e.preventDefault();
    const k = $("#fm-c").value, u = safeUrl($("#fm-u").value), t = $("#fm-t").value.trim();
    if (!u) { toast("Dán link bắt đầu bằng https://"); return; }
    $("#fm-u").value = ""; $("#fm-t").value = "";
    $("#fm-u").blur(); $("#fm-t").blur();
    addMat(k, t, u);
  });
  $$(".opts input").forEach(inp => inp.addEventListener("change", e => {
    const k = e.target.dataset.k;
    if (e.target.checked) { if (picks.length < 5 && !picks.includes(k)) picks.push(k); } else picks = picks.filter(x => x !== k);
    store.set("khdl-electives-v3", picks); render();
    const again = $("#el-" + k); if (again) again.focus();
  }));
  $$(".preset").forEach(b => b.addEventListener("click", () => {
    const pr = PRESETS.find(x => x.id === b.dataset.p); picks = pr ? pr.ks.slice() : [];
    store.set("khdl-electives-v3", picks); render();
    const again = $("#" + b.id); if (again) again.focus();
  }));
  on("#f-notice", "submit", e => {
    e.preventDefault();
    const text = $("#nt-text").value.trim(); if (!text) { toast("Nhập nội dung thông báo."); return; }
    $("#nt-text").value = ""; $("#nt-text").blur();
    const at = Date.now();
    store.set("khdl-notice-seen", at); /* admin vừa đăng thì không cần bật lại cho chính mình */
    patch({ notices: STATE.notices.concat([{ id: uid(), text, at }]) }, "Đã đăng thông báo");
  });
  on("#f-extra", "submit", e => {
    e.preventDefault();
    const fx = $("#f-extra");
    const v = $("#ex-date").value; if (!v) { toast("Chọn ngày."); return; }
    const dt = pd(v), dow = dt.getDay(), part = $("#ex-part").value;
    let fri, i = -1;
    if (dow === 5 && part === "Tối") { fri = dt; i = 0; }
    else if (dow === 6) { fri = addD(dt, -1); i = { "Sáng": 1, "Chiều": 2, "Tối": 3 }[part]; }
    else if (dow === 0 && part !== "Tối") { fri = addD(dt, -2); i = { "Sáng": 4, "Chiều": 5 }[part]; }
    if (i < 0) { toast("Chỉ thêm được tối thứ 6, các buổi thứ 7, sáng hoặc chiều chủ nhật."); return; }
    const md = $("#ex-mode").value, c = $("#ex-c").value;
    const room = md === "off" ? $("#ex-room").value.trim() : "";
    const link = md === "on" ? $("#ex-link").value.trim() : "";
    if (link && !safeUrl(link)) { toast("Link phải bắt đầu bằng https://"); return; }
    const p = { overrides: { [keyOf(ymd(fri), i)]: { c, mode: md, room: room || DEL, note: $("#ex-note").value.trim() || DEL } } };
    if (link) p.clinks = { [c]: { meet: link } };
    $$("#f-extra input, #f-extra select").forEach(x => x.blur());
    patch(p, "Đã thêm buổi học bù");
    fx.reset(); showForMode(fx, "off");
  });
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
  $$("[data-edit-member]").forEach(b => b.addEventListener("click", () => openMemberEditor(b.dataset.editMember)));
  $$("[data-del-member]").forEach(b => b.addEventListener("click", () => {
    const h = b.dataset.delMember, n = memberName(h);
    if (!confirm("Xóa " + n + " khỏi danh sách lớp? Người này sẽ không đăng nhập được nữa.")) return;
    /* Người trong danh sách gốc thì đánh dấu đã xóa, người admin thêm thì xóa hẳn */
    patch({ members: { [h]: ROSTER[h] ? { off: 1 } : DEL } }, "Đã xóa " + n);
    if (AV[h]) saveAvatar(h, null);
  }));
  $$("[data-goto-mat]").forEach(a => a.addEventListener("click", () => { gotoMat = a.dataset.gotoMat; }));
  if (tab === "tai-lieu" && gotoMat) {
    const el = $("#mat-" + gotoMat); gotoMat = "";
    if (el) { el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true }); }
  }
}

/* ================= boot ================= */
window.addEventListener("hashchange", () => render());
$("#dlg").addEventListener("close", () => setTimeout(flushPending, 0));
/* Mỗi phút kiểm tra: khi buổi học tiếp theo đổi (vừa học xong, hoặc vừa bắt đầu) thì vẽ lại để viền xanh và màu xám cập nhật */
let lastSig = "";
const sig = () => { const n = nextSession(); return n ? n.key + (n.at <= new Date() ? "L" : "") : "none"; };
setInterval(() => { if (!session.user) return; const s = sig(); if (s !== lastSig) { lastSig = s; renderSoon(); } }, 60 * 1000);
initData();
render();
lastSig = sig();
})();
