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
const hm = dt => p2(dt.getHours()) + ":" + p2(dt.getMinutes());
const fmtTime = ms => { const d = new Date(ms); return fmt(d) + " " + hm(d); };
const DOW = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const addD = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const dayStart = dt => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
const keyOf = (fri, i) => "d" + fri.replace(/-/g, "") + "s" + i;
const STARS = n => "★".repeat(n) + "☆".repeat(5 - n);
const safeUrl = u => /^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const TC = k => ({ thuctap: 6, dean: 9 })[k] || 3;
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
  x: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  pen: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
};

/* ================= data layer ================= */
/* Dữ liệu chung có 2 loại:
   1. khdl/state — chỉ admin ghi: overrides (đổi lịch từng buổi), materials (tài liệu của từng môn), clinks (link Drive + link online của môn),
      notices, members (thêm/xóa thành viên), groups (nhóm Zalo), events (lịch thi, hạn nộp), att (điểm danh).
   2. Mỗi thành viên tự ghi, không cần mật khẩu: profiles/{mã băm} (tên gọi, ảnh, số Zalo), absences/{buổi} (báo vắng). */
const DEL = { __del: 1 };
let STATE = normState({});
let PROF = {}, ABS = {}, AVL = {}; /* hồ sơ, báo vắng, ảnh kiểu cũ */
const DB = { mode: "demo", fs: null, ref: null, auth: null, error: "", loaded: false };

function normState(s) {
  return {
    overrides: s.overrides || {},
    materials: s.materials || {},
    clinks: s.clinks || {},
    notices: Array.isArray(s.notices) ? s.notices : [],
    members: s.members || {},
    groups: Array.isArray(s.groups) ? s.groups : [],
    events: Array.isArray(s.events) ? s.events : [],
    att: s.att || {}
  };
}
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
const saveErr = e => { console.error(e); toast(e && e.code === "permission-denied" ? "Không lưu được: không có quyền. Admin kiểm tra lại Firestore Rules." : "Không lưu được. Kiểm tra mạng rồi thử lại."); };
/* Ghi phần admin */
async function patch(p, okMsg) {
  try {
    if (DB.mode === "firebase") await DB.ref.set(toFs(p), { merge: true });
    else { deepMerge(STATE, p); store.set("khdl-demo-state", STATE); render(); }
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) { saveErr(e); return false; }
}
/* Ghi phần của từng thành viên (hồ sơ, báo vắng) */
async function pwrite(coll, id, data, okMsg) {
  try {
    if (DB.mode === "firebase") await DB.fs.collection(coll).doc(id).set(toFs(data), { merge: true });
    else {
      const all = store.get("khdl-demo-" + coll, {});
      all[id] = deepMerge(all[id] || {}, data);
      store.set("khdl-demo-" + coll, all); loadDemoColls(); render();
    }
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) { saveErr(e); return false; }
}
function loadDemoColls() { PROF = store.get("khdl-demo-profiles", {}); ABS = store.get("khdl-demo-absences", {}); AVL = store.get("khdl-demo-avatars", {}); }

/* ================= members & profiles ================= */
/* Danh sách lớp = danh sách gốc trong data.js, cộng người admin thêm, trừ người admin xóa */
function memberName(h) {
  const m = STATE.members[h];
  if (m && m.off) return "";
  return (m && m.n) || ROSTER[h] || "";
}
/* Tên hiển thị: tên tự đặt trong hồ sơ, nếu chưa có thì tên trong danh sách lớp */
const dispName = h => (PROF[h] && PROF[h].n) || memberName(h);
function allMembers() {
  const hs = new Set(Object.keys(ROSTER).concat(Object.keys(STATE.members)));
  return Array.from(hs).filter(h => memberName(h))
    .map(h => ({ h, n: dispName(h) }))
    .sort((a, b) => a.n.localeCompare(b.n, "vi"));
}
const AV_OK = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const avatarImg = h => { const v = (PROF[h] && PROF[h].img) || AVL[h] || ""; return AV_OK.test(v) ? v : ""; };
const initials = n => Array.from(String(n || "?").replace(/\s+/g, "")).slice(0, 2).join("").toLocaleUpperCase("vi");
function avatarHTML(h, n, size) {
  const img = avatarImg(h);
  const hue = parseInt(String(h).slice(0, 4), 16) % 360 || 210;
  return '<span class="av" style="--s:' + (size || 32) + "px;--h:" + hue + '">'
    + (img ? '<img src="' + esc(img) + '" alt="">' : esc(initials(n))) + "</span>";
}
const zaloOf = h => { const z = PROF[h] && PROF[h].zalo; return /^[0-9]{9,11}$/.test(z || "") ? z : ""; };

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
          STATE = normState(snap.exists ? snap.data() : {}); DB.error = ""; DB.loaded = true; markReady(); renderSoon();
        }, err => {
          console.error(err); markReady();
          DB.error = err.code === "permission-denied"
            ? "Không đọc được dữ liệu chung: Firestore chưa cấu hình quyền (Rules). Admin xem mục 2 trong README."
            : "Không tải được dữ liệu chung (" + err.code + ").";
          renderSoon();
        });
        const watch = (coll, set) => fs.collection(coll).onSnapshot(qs => {
          const m = {}; qs.forEach(d => { m[d.id] = d.data(); }); set(m); renderSoon();
        }, err => console.error(coll, err));
        watch("profiles", m => (PROF = m));
        watch("absences", m => (ABS = m));
        watch("avatars", m => { const o = {}; for (const k in m) if (m[k] && typeof m[k].img === "string") o[k] = m[k].img; AVL = o; });
        DB.auth.onAuthStateChanged(async u => {
          session.realAdmin = !!(u && u.email && (await sha256(u.email.toLowerCase())) === ADMIN_HASH);
          renderSoon();
        });
        return;
      } catch (e) { console.error(e); DB.error = "Cấu hình Firebase không hợp lệ."; DB.mode = "demo"; }
    }
  }
  STATE = normState(store.get("khdl-demo-state", {}));
  loadDemoColls();
  DB.loaded = true; markReady();
  session.realAdmin = !!store.get("khdl-demo-admin", false) && !!session.user && session.user.h === ADMIN_HASH;
}

/* ================= electives (per viewer) ================= */
let picks = store.get("khdl-electives-v3", PRESETS[0].ks).filter(k => C[k] && C[k].grp).slice(0, 5);
const ordered = () => picks.slice().sort((a, b) => C[a].rank - C[b].rank);
const resolveC = key => /^TC\d$/.test(key) ? (ordered()[+key[2] - 1] || null) : key;
const norm = cell => cell == null ? null : typeof cell === "string" ? { c: cell } : cell;
const semCourses = sem => sem.elective ? ordered() : sem.id === "hk4" ? ["thuctap", "dean"] : sem.courses;
const semOfCourse = k => SEM.find(s => s.elective ? !!(C[k] && C[k].grp) : semCourses(s).includes(k)) || SEM[0];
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
function sessionByKey(key) {
  const m = key.match(/^d(\d{4})(\d{2})(\d{2})s(\d)$/); if (!m) return null;
  const fri = m[1] + "-" + m[2] + "-" + m[3];
  return cellAt(findRowByFri(fri), +m[4]);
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
/* Báo vắng: thành viên tự báo trước buổi học. Điểm danh: admin (lớp trưởng) ghi lại trong buổi học. */
const absList = key => { const a = ABS[key] || {}; return Object.keys(a).filter(h => a[h] && memberName(h)); };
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
  const roll = rollOf(s.key);
  if (roll) {
    const total = allMembers().length, absN = Object.keys(roll.abs || {}).length;
    out.push(wasAbsent(s.key, h) ? '<span class="tag cancel">Bạn vắng</span>' : '<span class="tag offl">Bạn có mặt</span>');
    if (isAdmin()) out.push('<span class="muted">Điểm danh: ' + (total - absN) + "/" + total + " có mặt</span>");
  } else if (!s.past) {
    const ab = absList(s.key);
    if (ab.length) out.push('<span class="muted">Báo vắng: ' + ab.map(x => esc(dispName(x))).join(", ") + "</span>");
    out.push(ab.includes(h)
      ? '<span class="tag cancel">Bạn đã báo vắng</span><button type="button" class="link-btn" data-unabs="' + s.key + '">Hủy báo vắng</button>'
      : '<button type="button" class="link-btn" data-abs="' + s.key + '">Mình vắng buổi này</button>');
  }
  /* Nút điểm danh hiện từ 3 giờ trước buổi học trở đi */
  if (isAdmin() && s.at.getTime() - Date.now() < 3 * 3600e3) out.push('<button type="button" class="link-btn" data-roll="' + s.key + '">' + (roll ? "Sửa điểm danh" : "Điểm danh") + "</button>");
  return out.length ? '<div class="att">' + out.join("") + "</div>" : "";
}

/* ================= events (lịch thi, hạn nộp) ================= */
const KIND = { thi: "Thi", bt: "Bài tập", ck: "Bài cuối kỳ", bc: "Báo cáo / tiểu luận", khac: "Khác" };
const myDone = () => store.get("khdl-ev-done", {});
function untilText(ms) {
  const now = new Date(), due = new Date(ms);
  if (ms < now.getTime()) return { t: "Đã qua", cls: "past" };
  const days = Math.round((dayStart(due) - dayStart(now)) / 864e5);
  if (days === 0) return { t: "Hôm nay", cls: "urgent" };
  if (days === 1) return { t: "Ngày mai", cls: "urgent" };
  return { t: "Còn " + days + " ngày", cls: days <= 3 ? "urgent" : days <= 7 ? "soon" : "" };
}
function eventsSorted(filter) {
  return STATE.events.filter(e => e && e.due && (!filter || filter(e))).sort((a, b) => a.due - b.due);
}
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
    + (isAdmin() ? '<button type="button" class="link-btn" data-ev-edit="' + esc(e.id) + '">Sửa</button><button type="button" class="link-btn danger" data-ev-del="' + esc(e.id) + '">Xóa</button>' : "")
    + "</div></div></div>";
}
/* Kỳ thi trong lịch học kỳ (dải "Thi kết thúc học phần") cũng được đếm ngược */
function examBandsSoon(days) {
  const now = dayStart(new Date());
  return allBands().filter(b => b.kind === "exam").map(b => ({ b, d: Math.round((pd(b.from) - now) / 864e5) }))
    .filter(x => x.d >= 0 && x.d <= days);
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
  { id: "tai-lieu", n: "Môn học & tài liệu" },
  { id: "han-nop", n: "Lịch thi & hạn nộp" },
  { id: "thanh-vien", n: "Thành viên" },
  { id: "so-do", n: "Sơ đồ trường" },
  { id: "quan-ly", n: "Quản lý", admin: true }
];
function route() {
  const h = decodeURIComponent((location.hash || "").slice(1));
  if (h.startsWith("mon-") && C[h.slice(4)]) return { tab: "mon", k: h.slice(4) };
  const t = TABS.find(x => x.id === h && (!x.admin || isAdmin()));
  return { tab: t ? t.id : "tuan" };
}
const currentTab = () => route().tab;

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
  const r = route(), tab = r.tab;
  const list = allSessions();
  const next = nextSession(list);
  let html = topHTML() + nextHTML(next) + tabsHTML(tab === "mon" ? "tai-lieu" : tab);
  html += '<section class="panel" id="panel">';
  if (tab === "tuan") html += agendaHTML(list, next);
  else if (tab === "tai-lieu") html += materialsHTML();
  else if (tab === "mon") html += courseHTML(r.k, list, next);
  else if (tab === "han-nop") html += eventsHTML();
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
  const h = me(), n = dispName(h) || session.user.name;
  const unseen = unseenCount();
  let roleBtn = "";
  if (session.realAdmin && !session.preview) roleBtn = '<button type="button" id="preview-on" title="Xem trang giống như các bạn trong lớp đang thấy">Xem như thành viên</button>';
  else if (session.realAdmin && session.preview) roleBtn = '<span class="tag self">Đang xem như thành viên</span><button type="button" class="primary" id="preview-off">Trở về admin</button>';
  else if (h === ADMIN_HASH) roleBtn = '<button type="button" class="link-btn" id="to-admin">Đăng nhập admin</button>';
  return '<header class="top"><div><div class="eyebrow">Cao học Khoa học Dữ liệu · ĐH Quy Nhơn · 8460108</div><h1>Lịch học của lớp</h1></div>'
    + '<div class="who">'
    + '<button type="button" class="bell" id="bell" aria-label="Thông báo' + (unseen ? ", " + unseen + " chưa đọc" : "") + '">' + ICON.bell
    + (unseen ? '<span class="badge">' + unseen + "</span>" : "") + "</button>"
    + '<button type="button" class="me" id="me-av" title="Sửa hồ sơ của bạn">' + avatarHTML(h, n, 32) + "<span>" + esc(n) + "</span></button>"
    + (isAdmin() ? '<span class="tag admin">Admin</span>' : "")
    + roleBtn
    + '<button type="button" id="logout">Đăng xuất</button></div></header>'
    + (DB.error ? '<p class="demo">' + esc(DB.error) + "</p>" : "")
    + (DB.mode === "demo" ? '<p class="demo">Chế độ thử: dữ liệu chỉ lưu trên máy này. Làm theo README để cả lớp thấy cùng một lịch.</p>' : "");
}
function nextHTML(n) {
  if (!n) return '<div class="next"><span class="eyebrow">Buổi học tiếp theo</span><span>Không còn buổi học nào trên lớp. Giờ là giai đoạn thực tập và đề án.</span></div>';
  const live = n.at <= new Date();
  return '<div class="next"><span class="eyebrow">' + (live ? "Đang diễn ra" : "Buổi học tiếp theo") + '</span><a class="nb" href="#mon-' + n.c + '">' + esc(C[n.c].n) + "</a>"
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
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !navigator.standalone;
  const install = installEvt ? '<p><button type="button" id="install">Cài lên màn hình chính</button> để mở nhanh như một ứng dụng, xem được lịch cả khi mạng yếu.</p>'
    : ios ? "<p>Trên iPhone: bấm nút Chia sẻ của Safari rồi chọn <b>Thêm vào MH chính</b> để mở trang như một ứng dụng.</p>" : "";
  return '<div class="notes">' + install + '<p>HK1 theo thời khóa biểu chính thức. HK2–HK4 là lịch dự kiến, xếp theo kế hoạch đào tạo (Quyết định 2016/QĐ-ĐHQN) và nhịp học của HK1. Thay đổi lịch do admin cập nhật theo thông báo của giảng viên.</p>'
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
  const edit = isAdmin() && s.c ? '<button type="button" class="link-btn" data-edit="' + s.key + '">Sửa</button>' : "";
  const on = onlineHTML(s, false);
  const mat = s.c ? '<a href="#tai-lieu" data-goto-mat="' + s.c + '">Tài liệu</a>' : "";
  const name = s.c ? '<a class="sn-a" href="#mon-' + s.c + '">' + esc(C[s.c].n) + "</a>" : esc(s.hol);
  return '<div class="sess ' + s.mode + (s.c ? "" : " holi") + (s.past ? " done" : "") + (isNext ? " is-next" : "") + '" style="--h:' + (s.c ? C[s.c].h : 45) + '">'
    + '<div class="st"><span>' + s.slot.day + " " + fmtShort(s.at) + " · " + s.slot.part + " " + s.slot.time + "</span>"
    + (s.done ? doneTag : '<span class="tag ' + MODE_TAG[s.mode] + '">' + MODE_LABEL[s.mode] + "</span>")
    + (s.changed && !s.past ? '<span class="tag chg">Đã đổi</span>' : "") + "</div>"
    + '<div class="sn">' + name + "</div>"
    + (s.mode === "off" && !s.past ? '<div class="st">' + whereHTML(s) + "</div>" : "")
    + (s.note && !s.past ? '<div class="note">' + esc(s.note) + "</div>" : "")
    + attHTML(s)
    + ((on || mat || edit) ? '<div class="acts">' + on + mat + edit + "</div>" : "") + "</div>";
}
function upcomingHTML() {
  const now = Date.now();
  const evs = eventsSorted(e => e.due >= now && e.due - now <= 21 * 864e5);
  const exams = examBandsSoon(45);
  if (!evs.length && !exams.length) return "";
  return '<div class="spread"><h3>Sắp đến hạn</h3><a href="#han-nop">Xem tất cả lịch thi và hạn nộp</a></div>'
    + exams.map(x => '<div class="ev exam' + (x.d <= 7 ? " urgent" : "") + '"><div class="ev-cd">' + (x.d === 0 ? "Hôm nay" : "Còn " + x.d + " ngày") + '</div><div class="ev-b"><b>' + esc(x.b.text) + '</b><div class="st">' + fmt(pd(x.b.from)) + " – " + fmt(pd(x.b.to)) + "</div></div></div>").join("")
    + '<div class="evs">' + evs.map(evItem).join("") + "</div>";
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
  return '<h2>Lịch 2 tuần tới</h2>' + noticesHTML(3, false) + upcomingHTML() + '<div class="weeks">' + cols + "</div>" + later;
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
    const meta = [c.gv || (sem.status === "off" ? "" : "Giảng viên: chờ thông báo"), (d && !finished ? "đã học " + d + "/" : "") + n + " buổi" + (o ? " (" + o + " online)" : ""), TC(k) + " TC", "Độ khó " + STARS(c.dif)].filter(Boolean).join(" · ");
    return '<div class="lg' + (finished ? " done" : "") + '" style="--h:' + c.h + '"><span class="dot"></span><span class="n">' + tcOf(k) + '<a href="#mon-' + k + '">' + esc(c.n) + "</a>" + (finished ? ' <span class="tag done">✓ Đã học xong</span>' : "") + '</span><span class="m">' + esc(meta) + (c.desc ? "<br>" + esc(c.desc) : "")
      + '<span class="lg-links"><a href="#tai-lieu" data-goto-mat="' + k + '">Tài liệu</a>' + courseOnlineHTML(k) + "</span></span></div>";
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
      return '<td class="cell ' + (s.mode === "cancel" || s.mode === "self" ? s.mode : "") + (s.past ? " done" : "") + (isNext ? " next-slot" : "") + edc + '" style="--h:' + co.h + '"' + ed + ">"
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
  let html = '<h2>Môn học & tài liệu</h2>';
  html += '<p class="sub">Bấm vào tên môn để xem trang riêng của môn: buổi học, lịch thi, hạn nộp và tài liệu.'
    + (admin ? " Admin: thêm tài liệu ở cuối mỗi thẻ, bấm ✎ để sửa tên hoặc link của tài liệu đã thêm." : "") + "</p>";
  SEM.forEach(sem => {
    const keys = semCourses(sem);
    const extra = sem.elective ? Object.keys(STATE.materials).concat(Object.keys(STATE.clinks)).filter((k, i, a) => a.indexOf(k) === i && C[k] && C[k].grp && !keys.includes(k)) : [];
    const all = keys.concat(extra);
    if (!all.length) return;
    html += "<h3>" + sem.k + (sem.elective ? ' <span class="muted" style="font-weight:400;font-size:.85rem">(các môn tự chọn bạn đã tích)</span>' : "") + '</h3><div class="mats">' + all.map(k => matCard(k, admin)).join("") + "</div>";
  });
  return html;
}
function matListHTML(k, admin) {
  const items = STATE.materials[k] || [];
  if (!items.length) return "";
  return "<ul>" + items.map(it => "<li><span><a href=\"" + esc(safeUrl(it.u)) + '" target="_blank" rel="noopener">' + esc(it.t || it.u) + "</a>"
    + "<small>" + (it.at ? "Thêm ngày " + fmt(new Date(it.at)) : "") + "</small></span>"
    + (admin ? '<span class="row" style="gap:2px;flex-wrap:nowrap"><button type="button" class="x" data-edit-mat="' + k + "|" + esc(it.id) + '" aria-label="Sửa tài liệu">' + ICON.pen + '</button><button type="button" class="x" data-del-mat="' + k + "|" + esc(it.id) + '" aria-label="Xóa tài liệu">×</button></span>' : "") + "</li>").join("") + "</ul>";
}
function matCard(k, admin) {
  const items = STATE.materials[k] || [];
  const L = courseLink(k), drive = safeUrl(L.drive);
  return '<div class="mat" id="mat-' + k + '" tabindex="-1" style="--h:' + C[k].h + '"><a class="mat-t" href="#mon-' + k + '">' + esc(C[k].n) + "</a>"
    + '<div class="mat-links">' + (drive ? '<a href="' + esc(drive) + '" target="_blank" rel="noopener">Thư mục Drive</a>' : "") + courseOnlineHTML(k) + "</div>"
    + (items.length ? matListHTML(k, admin) : !drive ? '<span class="muted" style="font-size:.85rem">Chưa có tài liệu.</span>' : "")
    + (admin ? '<form class="add" data-add-mat="' + k + '"><input type="text" id="mt-' + k + '" placeholder="Tên tài liệu" aria-label="Tên tài liệu"><input type="url" id="mu-' + k + '" placeholder="Link https://..." aria-label="Link tài liệu" required><button type="submit">Thêm</button></form>'
      + '<details class="mat-admin"><summary>Link thư mục Drive và link học online của môn</summary><form class="panel" data-clink="' + k + '">'
      + '<label class="f" for="cd-' + k + '">Thư mục Google Drive của môn<input type="url" id="cd-' + k + '" value="' + esc(L.drive || "") + '" placeholder="https://drive.google.com/drive/folders/..."></label>'
      + '<label class="f" for="cm-' + k + '">Link học online (Google Meet, Zoom…) dùng cho mọi buổi online<input type="url" id="cm-' + k + '" value="' + esc(L.meet || "") + '" placeholder="https://meet.google.com/..."></label>'
      + '<div><button type="submit" class="primary">Lưu</button></div></form></details>' : "")
    + "</div>";
}
function openMatEditor(k, id) {
  const it = (STATE.materials[k] || []).find(x => x.id === id); if (!it) return;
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
    patch({ materials: { [k]: (STATE.materials[k] || []).map(x => x.id === id ? Object.assign({}, x, { t: t || u, u }) : x) } }, "Đã sửa tài liệu");
  });
}

/* ---------- course page ---------- */
function courseHTML(k, list, next) {
  const c = C[k], sem = semOfCourse(k), L = courseLink(k), admin = isAdmin();
  const ss = list.filter(s => s.c === k);
  const cls = ss.filter(isClass), done = cls.filter(s => s.done).length;
  const st = attStats(me(), k);
  const evs = eventsSorted(e => e.c === k);
  let html = '<p><a href="#tai-lieu">← Môn học & tài liệu</a></p>'
    + '<div class="course-h card" style="--h:' + c.h + '"><h2>' + esc(c.n) + "</h2>"
    + '<div class="sub">' + [sem.k, TC(k) + " tín chỉ", "Độ khó " + STARS(c.dif), c.gv || ""].filter(Boolean).map(esc).join(" · ") + "</div>"
    + (c.desc ? "<p>" + esc(c.desc) + "</p>" : "")
    + '<div class="row">' + (safeUrl(L.drive) ? '<a class="btn primary" href="' + esc(safeUrl(L.drive)) + '" target="_blank" rel="noopener">Thư mục Drive</a>' : "")
    + (safeUrl(L.meet) ? '<a class="btn on-btn" href="' + esc(safeUrl(L.meet)) + '" target="_blank" rel="noopener">Link học online</a>' : '<span class="muted nolink">Chưa có link online</span>') + "</div>"
    + '<div class="stats">'
    + (cls.length ? "<div><b>" + done + "/" + cls.length + "</b><span>buổi đã học</span></div>" : "")
    + (st.n ? "<div><b>" + st.a + "/" + st.n + "</b><span>buổi bạn vắng (đã điểm danh)</span></div>" : "")
    + (evs.filter(e => e.due >= Date.now()).length ? "<div><b>" + evs.filter(e => e.due >= Date.now()).length + "</b><span>hạn sắp tới</span></div>" : "")
    + "</div></div>";
  html += '<h3>Lịch thi & hạn nộp</h3>' + (evs.length ? '<div class="evs">' + evs.map(evItem).join("") + "</div>" : '<p class="muted">Chưa có.</p>')
    + (admin ? '<div><button type="button" data-ev-new="' + k + '">+ Thêm lịch thi hoặc hạn nộp cho môn này</button></div>' : "");
  html += "<h3>Tài liệu</h3>" + '<div class="mats one">' + matCard(k, admin) + "</div>";
  html += "<h3>Các buổi học</h3>" + (ss.length ? '<div class="slist">' + ss.map(s => sessCard(s, next)).join("") + "</div>" : '<p class="muted">Chưa có lịch.</p>');
  return html;
}

/* ---------- events page ---------- */
function eventsHTML() {
  const now = Date.now();
  const up = eventsSorted(e => e.due >= now), past = eventsSorted(e => e.due < now).reverse();
  const exams = examBandsSoon(400);
  let html = '<div class="spread"><h2>Lịch thi & hạn nộp</h2>' + (isAdmin() ? '<button type="button" class="primary" data-ev-new="">+ Thêm lịch thi hoặc hạn nộp</button>' : "") + "</div>"
    + '<p class="sub">Tích <b>Mình đã nộp</b> để đánh dấu bài đã xong. Dấu tích chỉ lưu trên máy của bạn.</p>';
  if (exams.length) html += exams.map(x => '<div class="ev exam' + (x.d <= 7 ? " urgent" : "") + '"><div class="ev-cd">' + (x.d === 0 ? "Hôm nay" : "Còn " + x.d + " ngày") + '</div><div class="ev-b"><b>' + esc(x.b.text) + '</b><div class="st">' + fmt(pd(x.b.from)) + " – " + fmt(pd(x.b.to)) + "</div></div></div>").join("");
  html += up.length ? '<div class="evs">' + up.map(evItem).join("") + "</div>" : '<p class="muted">Chưa có hạn nào sắp tới.</p>';
  if (past.length) html += '<details class="past-evs"><summary>Đã qua (' + past.length + ")</summary><div class=\"evs\">" + past.map(evItem).join("") + "</div></details>";
  return html;
}
function toLocalInput(ms) { const d = new Date(ms); return ymd(d) + "T" + hm(d); }
function openEventEditor(id, course) {
  const e = STATE.events.find(x => x.id === id) || { k: "bt", c: course || "" };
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
    const t = $("#ev-t").value.trim(), dv = $("#ev-due").value, u = $("#ev-u").value.trim();
    if (!t) { toast("Nhập tiêu đề."); return; }
    if (!dv) { toast("Chọn hạn."); return; }
    if (u && !safeUrl(u)) { toast("Link phải bắt đầu bằng https://"); return; }
    const [dp, tp] = dv.split("T"), [hh, mm] = (tp || "23:59").split(":").map(Number);
    const due = new Date(pd(dp).setHours(hh, mm, 0, 0)).getTime();
    const item = { id: id || uid(), k: $("#ev-k").value, c: $("#ev-c").value, t, due, u: safeUrl(u), note: $("#ev-note").value.trim() };
    dlg.close();
    patch({ events: id ? STATE.events.map(x => x.id === id ? item : x) : STATE.events.concat([item]) }, id ? "Đã sửa" : "Đã thêm. Cả lớp sẽ thấy đếm ngược.");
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
  html += '<div class="spread"><h2>Thành viên lớp</h2><span class="muted">' + list.length + " người</span></div>"
    + '<p class="sub">Bấm <b>Sửa hồ sơ</b> ở thẻ của bạn (hoặc ảnh của bạn ở góc trên) để đổi tên gọi, ảnh đại diện và thêm số Zalo.</p>';
  if (admin) html += '<div class="card"><form id="f-member" class="panel"><h3>Thêm thành viên</h3>'
    + '<p class="sub" style="margin:0">Người mới đăng nhập được ngay. Trang chỉ lưu mã băm của email, không lưu email.</p><div class="grid-form">'
    + '<label class="f" for="mb-email">Email trường<input type="email" id="mb-email" placeholder="ten82925480xx@hv.qnu.edu.vn" required></label>'
    + '<label class="f" for="mb-name">Tên gọi<input type="text" id="mb-name" placeholder="Ví dụ: Minh" required></label>'
    + '</div><div><button class="primary" type="submit">Thêm thành viên</button></div></form></div>';
  html += '<div class="people">' + list.map(m => {
    const self = m.h === h0, z = zaloOf(m.h);
    const st = admin ? attStats(m.h) : null;
    return '<div class="person">'
      + (self ? '<button type="button" class="av-btn" data-profile title="Sửa hồ sơ">' + avatarHTML(m.h, m.n, 48) + "</button>" : avatarHTML(m.h, m.n, 48))
      + '<div class="pn"><b>' + esc(m.n) + "</b>"
      + (self ? ' <span class="tag offl">Bạn</span>' : "") + (m.h === ADMIN_HASH ? ' <span class="tag admin">Admin</span>' : "")
      + (z ? '<div class="zl"><a class="btn sm zalo" href="' + esc(zaloUrl(z)) + '" target="_blank" rel="noopener">Zalo</a><span class="muted">' + esc(z) + "</span></div>" : "")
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
/* Hồ sơ: mỗi người tự sửa tên gọi, ảnh và số Zalo của mình */
function openProfile() {
  const dlg = $("#dlg"), h = me(), p = PROF[h] || {};
  const n = dispName(h);
  let img; /* undefined = giữ nguyên, null = bỏ ảnh, chuỗi = ảnh mới */
  dlg.innerHTML = '<form method="dialog" id="f-prof"><h3>Hồ sơ của bạn</h3>'
    + '<div class="row"><span id="av-prev">' + avatarHTML(h, n, 80) + "</span>"
    + '<div class="panel" style="flex:1;gap:6px"><label class="f" for="av-file">Ảnh đại diện<input type="file" id="av-file" accept="image/*"></label>'
    + (avatarImg(h) ? '<div><button type="button" class="link-btn" id="av-clear">Bỏ ảnh, dùng chữ cái đầu</button></div>' : "") + "</div></div>"
    + '<label class="f" for="pf-n">Tên gọi<input type="text" id="pf-n" maxlength="40" value="' + esc(n) + '" required></label>'
    + '<label class="f" for="pf-z">Số Zalo (không bắt buộc)<input type="tel" id="pf-z" inputmode="numeric" maxlength="14" value="' + esc(p.zalo || "") + '" placeholder="09xxxxxxxx"></label>'
    + '<p class="sub" style="margin:0">Cả lớp sẽ thấy tên, ảnh và số Zalo để nhắn cho nhau. Trang không có mật khẩu nên người ngoài rành kỹ thuật cũng có thể đọc được. Chỉ điền số Zalo nếu bạn thấy ổn.</p>'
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
    let z = $("#pf-z").value.replace(/[^0-9]/g, "");
    if (z.startsWith("84") && z.length >= 11) z = "0" + z.slice(2);
    if (z && !/^[0-9]{9,11}$/.test(z)) { toast("Số Zalo chưa đúng. Ví dụ: 0912345678"); return; }
    if (!nn) { toast("Nhập tên gọi."); return; }
    const data = { n: nn === memberName(h) ? DEL : nn, zalo: z || DEL, at: Date.now() };
    if (img !== undefined) data.img = img || DEL;
    dlg.close();
    const ok = await pwrite("profiles", h, data, "Đã lưu hồ sơ");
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
    + '<label class="f" for="ab-r">Lý do (không bắt buộc, cả lớp thấy)<input type="text" id="ab-r" maxlength="80" placeholder="Ví dụ: Đi công tác"></label>'
    + '<p class="sub" style="margin:0">Lớp trưởng sẽ thấy bạn đã báo vắng khi điểm danh.</p>'
    + '<div class="row"><button class="primary" type="submit">Báo vắng</button><button type="button" id="ab-close">Hủy</button></div></form>';
  dlg.showModal();
  $("#ab-close").addEventListener("click", () => dlg.close());
  $("#f-abs").addEventListener("submit", e => {
    e.preventDefault(); dlg.close();
    pwrite("absences", key, { [me()]: { r: $("#ab-r").value.trim().slice(0, 80), at: Date.now() } }, "Đã báo vắng");
  });
}
function openRoll(key) {
  const s = sessionByKey(key); if (!s) return;
  const roll = rollOf(key), reported = ABS[key] || {};
  const list = allMembers();
  const absent = h => roll ? !!(roll.abs && roll.abs[h]) : !!reported[h];
  const dlg = $("#dlg");
  dlg.innerHTML = '<form method="dialog" id="f-roll"><div><div class="eyebrow">' + s.slot.day + " " + fmt(s.at) + " · " + s.slot.part + "</div><h3>Điểm danh: " + esc(C[s.c].n) + "</h3></div>"
    + '<p class="sub" style="margin:0">Bỏ tích người vắng. ' + (roll ? "Đang sửa điểm danh đã lưu." : "Người đã tự báo vắng được bỏ tích sẵn.") + ' <span id="rl-count"></span></p>'
    + '<div class="roll">' + list.map(m => '<label class="roll-i" for="rl-' + m.h.slice(0, 12) + '"><input type="checkbox" id="rl-' + m.h.slice(0, 12) + '" data-h="' + m.h + '"' + (absent(m.h) ? "" : " checked") + ">"
      + avatarHTML(m.h, m.n, 28) + "<span>" + esc(m.n) + (reported[m.h] ? '<small>Đã báo vắng' + (reported[m.h].r ? ": " + esc(reported[m.h].r) : "") + "</small>" : "") + "</span></label>").join("") + "</div>"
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
  return '<h2>Quản lý lớp</h2>'
    + '<div class="card"><form id="f-notice" class="panel"><h3>Đăng thông báo</h3>'
    + '<label class="f" for="nt-text">Nội dung. Cả lớp sẽ thấy thông báo bật lên khi mở trang, và chuông có số đỏ.<textarea id="nt-text" placeholder="Ví dụ: Cô báo chiều thứ 7 (09/01) học online, chủ nhật nghỉ."></textarea></label>'
    + '<div><button class="primary" type="submit">Đăng thông báo</button></div></form></div>'
    + noticesHTML(99, true)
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
    + '<li><b>Điểm danh:</b> nút Điểm danh hiện trên thẻ buổi học từ 3 giờ trước giờ học.</li>'
    + '<li><b>Tài liệu, link Drive, link online:</b> tab Môn học & tài liệu.</li>'
    + '<li><b>Lịch thi, hạn nộp:</b> tab Lịch thi & hạn nộp.</li>'
    + '<li><b>Thành viên, nhóm Zalo:</b> tab Thành viên.</li>'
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
  const each = (sel, fn) => $$(sel).forEach(el => el.addEventListener("click", () => fn(el)));
  on("#logout", "click", logout);
  on("#bell", "click", openNotices);
  on("#me-av", "click", openProfile);
  on("#install", "click", async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; render(); });
  on("#preview-on", "click", () => { session.preview = true; if (currentTab() !== (location.hash || "").slice(1)) location.hash = "tuan"; render(); toast("Đang xem như thành viên. Bấm \"Trở về admin\" để sửa lịch."); });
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
  each("[data-unabs]", b => pwrite("absences", b.dataset.unabs, { [me()]: DEL }, "Đã hủy báo vắng"));
  each("[data-roll]", b => openRoll(b.dataset.roll));
  each("[data-del-notice]", b => patch({ notices: STATE.notices.filter(n => n.id !== b.dataset.delNotice) }, "Đã xóa thông báo"));
  each("[data-del-mat]", b => {
    const [k, id] = b.dataset.delMat.split("|");
    if (!confirm("Xóa tài liệu này?")) return;
    patch({ materials: { [k]: (STATE.materials[k] || []).filter(it => it.id !== id) } }, "Đã xóa tài liệu");
  });
  each("[data-edit-mat]", b => { const [k, id] = b.dataset.editMat.split("|"); openMatEditor(k, id); });
  $$("[data-add-mat]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const k = f.dataset.addMat;
    const u = safeUrl($("#mu-" + k).value), t = $("#mt-" + k).value.trim();
    if (!u) { toast("Dán link bắt đầu bằng https://"); return; }
    $("#mu-" + k).blur(); $("#mt-" + k).blur();
    patch({ materials: { [k]: (STATE.materials[k] || []).concat([{ id: uid(), t: t || u, u, at: Date.now() }]) } }, "Đã thêm tài liệu cho " + C[k].n);
  }));
  $$("[data-clink]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    const k = f.dataset.clink, d = $("#cd-" + k).value.trim(), m = $("#cm-" + k).value.trim();
    if ((d && !safeUrl(d)) || (m && !safeUrl(m))) { toast("Link phải bắt đầu bằng https://"); return; }
    $("#cd-" + k).blur(); $("#cm-" + k).blur();
    patch({ clinks: { [k]: { drive: d || DEL, meet: m || DEL } } }, "Đã lưu link của " + C[k].n);
  }));
  each("[data-ev-new]", b => openEventEditor("", b.dataset.evNew));
  each("[data-ev-edit]", b => openEventEditor(b.dataset.evEdit));
  each("[data-ev-del]", b => { if (confirm("Xóa mục này?")) patch({ events: STATE.events.filter(x => x.id !== b.dataset.evDel) }, "Đã xóa"); });
  $$("[data-evdone]").forEach(x => x.addEventListener("change", () => {
    const d = myDone(); if (x.checked) d[x.dataset.evdone] = 1; else delete d[x.dataset.evdone];
    store.set("khdl-ev-done", d); render();
  }));
  each("[data-grp-new]", () => openGroupEditor(""));
  each("[data-grp-edit]", b => openGroupEditor(b.dataset.grpEdit));
  each("[data-grp-del]", b => { if (confirm("Xóa nhóm này khỏi danh sách?")) patch({ groups: STATE.groups.filter(x => x.id !== b.dataset.grpDel) }, "Đã xóa nhóm"); });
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
window.addEventListener("appinstalled", () => { installEvt = null; toast("Đã cài lên màn hình chính"); renderSoon(); });
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(e => console.error(e));
window.addEventListener("hashchange", () => { render(); if (currentTab() !== "tai-lieu") window.scrollTo(0, 0); });
$("#dlg").addEventListener("close", () => setTimeout(flushPending, 0));
/* Mỗi phút kiểm tra: khi buổi học tiếp theo đổi (vừa học xong, hoặc vừa bắt đầu) hoặc sang ngày mới thì vẽ lại */
let lastSig = "";
const sig = () => { const n = nextSession(); return ymd(new Date()) + (n ? n.key + (n.at <= new Date() ? "L" : "") : "none"); };
setInterval(() => { if (!session.user) return; const s = sig(); if (s !== lastSig) { lastSig = s; renderSoon(); } }, 60 * 1000);
initData();
render();
lastSig = sig();
})();
