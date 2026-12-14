/* 원마클 훈련방 대시보드: data/<연도>.json 을 읽어 그린다 (보기 전용) */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const WD = "일월화수목금토";
const pad = (n) => String(n).padStart(2, "0");
const today = () => { const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`; };
let TODAY = today();
const toDate = (d) => new Date(d + "T00:00:00");
const md = (d) => { const x = toDate(d); const y = D && x.getFullYear() !== D.year ? `${x.getFullYear()}년 ` : ""; return `${y}${x.getMonth() + 1}월 ${x.getDate()}일 (${WD[x.getDay()]})`; };
const ymdShort = (d) => { const x = toDate(d); return `${String(x.getFullYear()).slice(2)}.${x.getMonth() + 1}.${x.getDate()}`; };
const dday = (d) => Math.round((toDate(d) - toDate(TODAY)) / 86400000);
const genTxt = (g) => (g === null || g === undefined || g === "" ? "" : `${g}기`);
const tel = (p) => String(p || "").replace(/[^0-9+]/g, "");

const ICON = {
  home: '<svg viewBox="0 0 24 24"><path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5.5h4V20"/></svg>',
  notice: '<svg viewBox="0 0 24 24"><path d="M4 10v4a1 1 0 0 0 1 1h2l6 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
  schedule: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  members: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 5.3a3.3 3.3 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/></svg>',
  races: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="6.3" cy="8.3" r=".6"/><circle cx="17.7" cy="8.3" r=".6"/><circle cx="6.3" cy="15.7" r=".6"/><circle cx="17.7" cy="15.7" r=".6"/><path d="M9 12h6"/></svg>',
  training: '<svg viewBox="0 0 24 24"><circle cx="14" cy="4.5" r="2"/><path d="M6 21l3.5-6 3 2.5 1.5 3.5M9.5 15l1.5-5.5 3.5 1.5 2.5 2.5h3M11 9.5L7.5 9 5 11.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2z"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/></svg>',
};
// 자주 보는 순서: 홈 → 공지 → 일정 → 대회 → 훈련 → 회원(찾을 때만)
const TABS = [["home", "홈"], ["notice", "공지"], ["schedule", "일정"], ["races", "대회"], ["training", "훈련"], ["members", "회원"]];

let D = null;          // 현재 연도 데이터
let IDX = null;        // 계산해 둔 색인
const state = { month: null, q: null, query: "", race: null };

/* ---------- 데이터 ---------- */
async function getJSON(url) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${url} (${r.status})`);
  return r.json();
}

function buildIndex(d) {
  const member = new Map(d.members.map((m) => [m.name, m]));
  const raceDate = new Map(d.races.map((r) => [r.name, r.date]));
  const entriesBy = new Map();
  for (const e of d.entries) {
    if (!member.has(e.name)) continue; // 회원명부에 없는 이름(동반자)은 제외
    const x = { ...e, date: raceDate.get(e.race) || "" };
    if (!entriesBy.has(e.name)) entriesBy.set(e.name, []);
    entriesBy.get(e.name).push(x);
  }
  for (const list of entriesBy.values()) list.sort((a, b) => b.date.localeCompare(a.date));
  const qOf = new Map(d.training.sessions.map((s) => [s.date, s.q]));
  return { member, entriesBy, qOf };
}

const joined = (e) => e.attend !== "불참";
function entryStatus(e) {
  if (e.attend) return e.attend;
  return e.date && e.date > TODAY ? "참가 예정" : "참가";
}
function pbOf(list) {
  const best = {};
  for (const e of list) if (joined(e) && e.sec && (!best[e.event] || e.sec < best[e.event].sec)) best[e.event] = e;
  return ["풀", "하프", "10km", "5km"].filter((k) => best[k]).map((k) => best[k]);
}
function trainingOf(name) {
  const dates = has(D.training.attend, name) ? D.training.attend[name] : [];
  const q = [0, 0, 0, 0];
  for (const d of dates) { const k = IDX.qOf.get(d); if (k) q[k - 1]++; }
  return { dates, q };
}

/* ---------- 공통 조각 ---------- */
function avatar(m) {
  return `<span class="avatar${m.gender === "여" ? " f" : ""}" aria-hidden="true">${esc(m.name.slice(-2))}</span>`;
}
function personRow(m, badges = "") {
  const t = tel(m.phone);
  return `<li>
    <button class="person" type="button" data-name="${esc(m.name)}">
      ${avatar(m)}
      <span class="p-main"><span class="p-top"><span class="p-name">${esc(m.name)}</span>${badges}</span>
        <span class="p-sub">${[genTxt(m.gen), m.gender].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}${m.phone ? `<span class="ph">${esc(m.phone)}</span>` : ""}</span></span>
    </button>
    ${t ? `<a class="tel" href="tel:${esc(t)}" aria-label="${esc(m.name)}에게 전화 ${esc(m.phone)}">${ICON.phone}<span class="tel-word" aria-hidden="true">전화</span><span class="tel-num" aria-hidden="true">${esc(m.phone)}</span></a>` : ""}
  </li>`;
}
function peopleList(list, badgeFn) {
  if (!list.length) return "";
  return `<ul class="people">${list.map((m) => personRow(m, badgeFn ? badgeFn(m) : "")).join("")}</ul>`;
}
const badge = (text, sr, cls = "") => `<span class="badge big ${cls}"><span class="sr">${esc(sr)} </span>${esc(text)}</span>`;
function empty(title, text) {
  return `<div class="empty"><b>${esc(title)}</b>${esc(text)}</div>`;
}
function header(title, sub) {
  return `<h1 class="page">${esc(title)}</h1>${sub ? `<p class="page-sub">${esc(sub)}</p>` : ""}`;
}
const TYPE_CLASS = { "정기대회": "race", "정기훈련": "train", "월례회의": "meet", "행사": "event" };
const typeClass = (t) => (has(TYPE_CLASS, t) ? TYPE_CLASS[t] : "");
function announce(text) { $("#live").textContent = text; }
let shownHash = location.hash; // 지금 화면에 보이는 탭 주소
let toastTimer;
function toast(text) {
  const el = $("#toast") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "toast" }));
  el.textContent = text;
  el.className = "show";
  announce(text);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ""; }, 2000);
}

/* ---------- 화면: 공지 ---------- */
// 엑셀에서 일부 글자에만 준 서식(fmt: [[시작, 끝, {c 색, b 굵게, i 기울임, u 밑줄, strike 취소선, z 크기 배율}]])
function fmtCss(st) {
  const css = [];
  if (/^#[0-9A-F]{6}$/i.test(st.c || "")) css.push(`color:${st.c}`);
  if (st.b) css.push("font-weight:800");
  if (st.i) css.push("font-style:italic");
  const deco = [st.u && "underline", st.strike && "line-through"].filter(Boolean).join(" ");
  if (deco) css.push(`text-decoration:${deco}`);
  const z = Number(st.z);
  if (z >= 0.8 && z <= 2) css.push(`font-size:${z}em`);
  return css.join(";");
}
// text = 내용 중 off 위치부터의 조각. 서식 구간에 걸친 글자만 <span style>로 감싼다
function fmtHtml(text, off, fmt) {
  if (!fmt || !fmt.length) return esc(text);
  const end = off + text.length;
  const cuts = new Set([off, end]);
  for (const [a, b] of fmt) { if (a > off && a < end) cuts.add(a); if (b > off && b < end) cuts.add(b); }
  const pts = [...cuts].sort((x, y) => x - y);
  let out = "";
  for (let k = 0; k < pts.length - 1; k++) {
    const piece = esc(text.slice(pts[k] - off, pts[k + 1] - off));
    const hit = fmt.find(([a, b]) => a <= pts[k] && pts[k] < b);
    const css = hit && fmtCss(hit[2]);
    out += css ? `<span style="${css}">${piece}</span>` : piece;
  }
  return out;
}
// 주소(http…)는 눌러 열 수 있게. 나머지 글자는 모두 이스케이프
function linkify(text, off = 0, fmt = null) {
  let p = off;
  return String(text || "").split(/(https?:\/\/[^\s<>"']+)/).map((part, i) => {
    const html = fmtHtml(part, p, fmt);
    p += part.length;
    return i % 2 ? `<a href="${esc(part)}" target="_blank" rel="noopener noreferrer">${html}</a>` : html;
  }).join("");
}
// 글머리: 기호 한 글자(뒤 띄어쓰기 없어도 됨) 또는 "1." "가." "①" (뒤에 띄어쓰기)
const BULLET = /^((?:[-·•∙※▣□■◆◇○●▶►▷>*✔✓]\s*)|(?:(?:\d{1,2}|[가-하])[.)]|[①-⑳])\s+)(.*)$/;
function bodyHtml(text, fmt) {
  text = String(text);
  const lines = []; // [줄이 시작하는 위치, 줄]
  const br = /\r?\n/g;
  let start = 0, m;
  while ((m = br.exec(text))) { lines.push([start, text.slice(start, m.index)]); start = m.index + m[0].length; }
  lines.push([start, text.slice(start)]);
  return lines.map(([off, line]) => {
    const lead = line.match(/^[ \t\u3000]*/)[0];
    const ind = [...lead].reduce((n, c) => n + (c === "\t" || c === "\u3000" ? 2 : 1), 0); // 앞 칸 띄운 만큼 들여쓰기
    const rest = line.slice(lead.length).trimEnd();
    if (!rest) return '<div class="ln gap"></div>';
    const restOff = off + lead.length;
    const style = ind ? ` style="padding-left:${ind * 0.5}em"` : "";
    const b = rest.match(BULLET);
    return b && b[2]
      ? `<div class="ln hang"${style}><span class="mk">${esc(b[1].trim())}</span><span class="tx">${linkify(b[2], restOff + b[1].length, fmt)}</span></div>`
      : `<div class="ln"${style}>${linkify(rest, restOff, fmt)}</div>`;
  }).join("");
}
function viewNotice() {
  const list = [...(D.notices || [])].sort((a, b) => (b.pin - a.pin) || (b.date || "").localeCompare(a.date || ""));
  if (!list.length) return header("공지") + empty("등록된 공지가 없습니다.", "");
  return `<div class="stick">${header("공지", "공지를 모아 봅니다")}</div>` +
    `<div class="notices">${list.map((n) => `<article class="notice${n.pin ? " pin" : ""}">
      <div class="n-head">${n.pin ? `<span class="n-pin">${ICON.pin}중요</span>` : ""}${n.date ? `<time datetime="${esc(n.date)}">${esc(md(n.date))}</time>` : ""}</div>
      <h2>${esc(n.title)}</h2>
      ${n.body ? `<div class="n-body">${bodyHtml(n.body, n.fmt)}</div>` : ""}
    </article>`).join("")}</div>`;
}

// 예전에 넣었던 설치용 서비스워커가 남은 휴대폰에서 지운다
if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});

/* ---------- 화면: 홈(대문) ---------- */
// 열자마자 "다음에 뭐가 있나": 다음 대회 D-day · 일요훈련 · 새 공지 · 바로가기
function viewHome() {
  const race = D.races.filter((r) => r.date && r.date >= TODAY).sort((a, b) => a.date.localeCompare(b.date))[0];
  const train = D.schedule.find((x) => x.type === "정기훈련" && x.date >= TODAY);
  const notes = [...(D.notices || [])].sort((a, b) => (b.pin - a.pin) || (b.date || "").localeCompare(a.date || "")).slice(0, 2);
  const n = race ? dday(race.date) : null;
  const hero = race
    ? `<a class="h-race" href="#races" data-pick="${esc(race.name)}">
        <span class="h-label">다음 대회</span>
        <span class="h-row"><span class="h-name">${esc(race.name)}</span>
          <span class="h-dday${n === 0 ? " today" : ""}">${n === 0 ? "오늘" : `<span aria-hidden="true">D-${n}</span><span class="sr">${n}일 남음</span>`}</span></span>
        <span class="h-sub">${esc(md(race.date))}${race.place ? " · " + esc(race.place) : ""}</span>
      </a>`
    : `<div class="h-race"><span class="h-label">다음 대회</span><span class="h-name">예정된 대회가 없습니다</span></div>`;
  const tn = train ? dday(train.date) : null;
  const trainCard = train
    ? `<a class="h-card" href="#schedule">
        <span class="h-ico" aria-hidden="true">${ICON.training}</span>
        <span class="h-txt"><b>${tn <= 6 ? "이번 주 일요훈련" : "다음 일요훈련"}</b>
          <span>${esc(md(train.date))}${train.time ? " " + esc(train.time) : ""}</span>
          ${train.place ? `<span>${esc(train.place)}</span>` : ""}</span>
      </a>`
    : `<div class="h-card"><span class="h-ico" aria-hidden="true">${ICON.training}</span><span class="h-txt"><b>일요훈련</b><span>예정된 훈련이 없습니다</span></span></div>`;
  const noteList = notes.length
    ? `<ul class="h-notes">${notes.map((x) => `<li><a href="#notice">${x.pin ? '<span class="n-pin">중요</span>' : ""}<span class="h-nt">${esc(x.title)}</span>${x.date ? `<time datetime="${esc(x.date)}">${esc(ymdShort(x.date))}</time>` : ""}</a></li>`).join("")}</ul>`
    : `<p class="h-none">등록된 공지가 없습니다.</p>`;
  const go = TABS.filter(([k]) => !["home", "notice"].includes(k))
    .map(([k, label]) => `<a href="#${k}">${ICON[k]}<span>${label}</span></a>`).join("");
  return `<h1 class="sr">원마클 홈</h1>${hero}${trainCard}
    <section class="h-sec" aria-labelledby="h-notice"><div class="h-head"><h2 id="h-notice">새 공지</h2><a href="#notice">전체 보기</a></div>${noteList}</section>
    <nav class="h-go" aria-label="바로가기">${go}</nav>`;
}

/* ---------- 화면: 일정 ---------- */
function viewSchedule() {
  const items = D.schedule.filter((x) => x.date >= TODAY); // 지난 일정은 보여주지 않음
  if (!items.length) return header("월별 일정") + empty("다가오는 일정이 없습니다.", "");
  const months = [...new Set(items.map((x) => x.date.slice(0, 7)))].sort();
  if (!state.month || !months.includes(state.month)) {
    const cur = TODAY.slice(0, 7);
    state.month = months.find((m) => m >= cur) || months[months.length - 1];
  }
  const next = items.find((x) => x.date >= TODAY);
  let bib = "";
  if (next) {
    const n = dday(next.date);
    bib = `<section class="bib" aria-label="다가오는 일정">
      <div class="bib-strip"><span>다가오는 일정</span><span class="tag ${typeClass(next.type)}">${esc(next.type)}</span></div>
      <div class="bib-num${n === 0 ? " today" : ""}">${n === 0 ? "오늘" : `<span aria-hidden="true">D-${n}</span><span class="sr">${n}일 남음</span>`}</div>
      <div class="bib-info"><b>${esc(next.title)}</b>
        <span>${esc(md(next.date))}${next.time ? " " + esc(next.time) : ""}</span>
        ${next.place ? `<span>${esc(next.place)}</span>` : ""}</div>
    </section>`;
  }
  const chips = months.map((m) => {
    const [y, mo] = m.split("-");
    const cnt = items.filter((x) => x.date.startsWith(m)).length;
    return `<button class="chip" type="button" data-month="${esc(m)}" aria-pressed="${m === state.month}">${y !== String(D.year) ? esc(y.slice(2)) + "년 " : ""}${+mo}월<small><span class="sr">일정 </span>${cnt}<span class="sr">건</span></small></button>`;
  }).join("");
  const list = items.filter((x) => x.date.startsWith(state.month)).map((x) => {
    const d = toDate(x.date);
    const cls = x.date === TODAY ? "is-today" : "";
    return `<li class="${cls}">
      <div class="day${d.getDay() === 0 ? " sun" : ""}"><b>${d.getDate()}</b><span>${WD[d.getDay()]}요일</span></div>
      <div><span class="ev-type ${typeClass(x.type)}">${esc(x.type)}</span>
        <span class="ev-title">${esc(x.title)}</span>
        <span class="ev-meta">${[x.time, x.place].filter(Boolean).map(esc).join("  ")}</span>
        ${x.memo ? `<span class="ev-memo">${esc(x.memo)}</span>` : ""}</div>
    </li>`;
  }).join("");
  return `<div class="stick s-head">${header("월별 일정", "정기대회, 정기훈련, 월례회의 등 단체 일정")}</div>${bib}` +
    `<div class="stick s-under"><div class="chips" role="group" aria-label="월 선택">${chips}</div></div><ul class="agenda">${list}</ul>`;
}

/* ---------- 화면: 회원명부 ---------- */
function memberMatches() {
  const q = state.query.trim();
  if (!q) return D.members;
  const digits = /^[\d\s+-]{3,}$/.test(q) ? tel(q) : ""; // 숫자 3자리 이상일 때만 전화번호로 찾기
  return D.members.filter((m) => m.name.includes(q) || genTxt(m.gen).includes(q) || String(m.gen ?? "") === q ||
    (digits && tel(m.phone).includes(digits)));
}
function memberList() {
  const list = memberMatches();
  return list.length ? peopleList(list) : empty("찾는 회원이 없습니다.", "이름을 다시 확인해 주세요.");
}
function viewMembers() {
  const n = memberMatches().length;
  return `<div class="stick">${header("회원명부", "이름을 누르면 자세한 내용을 볼 수 있습니다")}<div class="toolbar"><input class="search" id="q" type="search" placeholder="이름·기수·전화번호 찾기" value="${esc(state.query)}" aria-label="회원 찾기" autocomplete="off">
     <span class="count" id="mcount">${n}명</span></div></div><div id="mlist">${memberList()}</div>`;
}
// 입력칸은 그대로 두고 목록만 바꾼다(한글 조합이 끊기지 않게)
function updateMembers() {
  const n = memberMatches().length;
  $("#mlist").innerHTML = memberList();
  $("#mcount").textContent = `${n}명`;
  announce(`${n}명 찾았습니다`);
}

/* ---------- 화면: 대회참가현황 ---------- */
// 기수 오름차순(선배 먼저), 기수가 없으면 맨 뒤, 같은 기수는 이름순
const genNum = (m) => (Number.isFinite(parseFloat(m.gen)) ? parseFloat(m.gen) : 1e9);
const byGen = (a, b) => genNum(a) - genNum(b) || a.name.localeCompare(b.name, "ko");
function viewRaces() {
  const races = [...D.races].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  if (state.race && !races.some((r) => r.name === state.race)) state.race = null;
  const cards = races.map((r) => {
    const n = D.entries.filter((e) => e.race === r.name && joined(e)).length;
    const done = r.date && r.date < TODAY;
    const dl = r.deadline && r.deadline >= TODAY && !done ? dday(r.deadline) : null; // 클럽 마감 전에만
    return `<button type="button" class="race-card${done ? " done" : ""}" data-race="${esc(r.name)}" aria-pressed="${r.name === state.race}"><b>${esc(r.name)}</b>
      <span>${r.date ? esc(ymdShort(r.date)) : "날짜 미정"} / ${n}명 ${done ? "참가" : "신청"}</span>
      ${dl === null ? "" : `<em class="dl">${dl === 0 ? "오늘 신청 마감" : `신청 마감 D-${dl}`}<span class="sr"> (${esc(md(r.deadline))})</span></em>`}</button>`;
  }).join("");
  const top = (sec) => `<div class="stick">${header("대회참가현황", "대회를 누르면 그 대회 참가자만, 이름을 누르면 대회 기록을 볼 수 있습니다")}${cards ? `<div class="race-row" role="group" aria-label="대회 선택">${cards}</div>` : ""}${sec}</div>`;

  if (state.race) {
    const r = races.find((x) => x.name === state.race);
    const done = r.date && r.date < TODAY;
    const list = D.entries.filter((e) => e.race === r.name && joined(e) && IDX.member.has(e.name))
      .sort((a, b) => byGen(IDX.member.get(a.name), IDX.member.get(b.name)));
    const byName = new Map(list.map((e) => [e.name, e]));
    return top(`<div class="sec-row"><h2 class="sec" title="${esc(r.name)}"><span class="sec-name">${esc(r.name)}</span> <span class="sec-n">${list.length}명 ${done ? "참가" : "신청"}</span></h2>
        <button type="button" class="chip" data-race="">전체 보기</button></div>
      <p class="page-sub race-where">${[r.date ? md(r.date) : "", r.place].filter(Boolean).map(esc).join(" / ")}</p>`) +
      (list.length
        ? peopleList(list.map((e) => IDX.member.get(e.name)), (m) => {
          const e = byName.get(m.name);
          return (e.event ? badge(e.event, "종목") : "") + (e.record ? badge(e.record, "기록", "rec-badge") : "") +
            (e.attend ? badge(e.attend, "참석", "red") : "");
        })
        : empty("참가 회원이 없습니다.", "참가신청 시트에 입력하면 나옵니다."));
  }

  const people = D.members
    .map((m) => ({ m, n: (IDX.entriesBy.get(m.name) || []).filter(joined).length }))
    .filter((x) => x.n)
    .sort((a, b) => byGen(a.m, b.m));
  const count = new Map(people.map((x) => [x.m.name, x.n]));
  return top(`<h2 class="sec">참가 회원 ${people.length}명</h2>`) +
    (people.length
      ? peopleList(people.map((x) => x.m), (m) => badge(`${count.get(m.name)}회`, "대회"))
      : empty("아직 참가한 회원이 없습니다.", "참가신청 시트에 입력하면 나옵니다."));
}

/* ---------- 화면: 정기훈련 참가현황 ---------- */
function viewTraining() {
  const sess = D.training.sessions;
  const qs = [1, 2, 3, 4];
  const attendIn = (name, q) => trainingOf(name).q[q - 1];
  if (!state.q) {
    const curQ = sess.find((s) => s.date >= TODAY)?.q;
    const withData = qs.filter((q) => D.members.some((m) => attendIn(m.name, q)));
    state.q = withData.includes(curQ) ? curQ : withData[withData.length - 1] || curQ || 1;
  }
  const chips = qs.map((q) => `<button class="chip" type="button" data-q="${q}" aria-pressed="${q === state.q}">${q}분기</button>`).join("");
  const total = sess.filter((s) => s.q === state.q).length;
  const people = D.members.map((m) => ({ m, n: attendIn(m.name, state.q) })).filter((x) => x.n > 0)
    .sort((a, b) => byGen(a.m, b.m));
  const sum = people.reduce((a, x) => a + x.n, 0);
  return (D.demo ? `<p class="demo">지금 보이는 출석은 화면 확인용 <b>예시</b>입니다. 실제 출석부 기록이 아닙니다.</p>` : "") +
    `<div class="stick">${header("정기훈련 참가현황", "분기마다 한 번이라도 참석한 회원입니다")}
    <div class="chips" role="group" aria-label="분기 선택">${chips}</div>
    <div class="stats">
      <div class="stat"><b>${people.length}명</b><span>참석 회원</span></div>
      <div class="stat"><b>${total}회</b><span>훈련 일정</span></div>
      <div class="stat"><b>${people.length ? (sum / Math.max(1, total)).toFixed(1) : 0}명</b><span>회당 평균</span></div>
    </div></div>` +
    (people.length
      ? peopleList(people.map((x) => x.m), (m) => badge(`${attendIn(m.name, state.q)}회`, "출석"))
      : empty(`${state.q}분기 출석 기록이 없습니다.`, ""));
}

/* ---------- 상세 시트 ---------- */
let opener = null;
let sheetDates = []; // 훈련 탭 상세: 지금 보고 있는 회원의 출석일
// q = 0 이면 전체(분기별로 묶어서), 1~4 면 그 분기만
function attList(q) {
  const groups = [1, 2, 3, 4].filter((k) => !q || k === q)
    .map((k) => ({ k, dates: sheetDates.filter((d) => IDX.qOf.get(d) === k).sort() })).filter((x) => x.dates.length);
  if (!groups.length) return `<p class="muted">${q ? `${q}분기에 ` : ""}출석한 정기훈련이 없습니다.</p>`;
  return groups.map((x) => `<h4 class="q-head">${x.k}분기 출석 ${x.dates.length}회</h4>
    <ul class="att">${x.dates.map((d) => `<li>${esc(ymdShort(d))} (${WD[toDate(d).getDay()]})</li>`).join("")}</ul>`).join("");
}
function openPerson(name, from) {
  const m = IDX.member.get(name);
  if (!m) return;
  const list = IDX.entriesBy.get(name) || [];
  const pbs = pbOf(list);
  const tr = trainingOf(name);
  const t = tel(m.phone);
  const rows = list.map((e) => `<tr>
      <td>${e.date ? esc(ymdShort(e.date)) : ""}</td>
      <td>${esc(e.race)}<small>${esc(e.event)} / ${esc(entryStatus(e))}</small></td>
      <td class="t">${e.record && joined(e) ? esc(e.record) : '<span class="muted">-</span>'}</td></tr>`).join("");
  const birth = m.birth ? `${toDate(m.birth).getFullYear()}년 ${toDate(m.birth).getMonth() + 1}월 ${toDate(m.birth).getDate()}일${m.age != null ? ` (만 ${m.age}세)` : ""}` : "-";
  const tab = current(); // 대회 탭 = 대회만, 훈련 탭 = 훈련만, 그 밖(회원) = 둘 다
  const showRace = tab !== "training", showTrain = tab !== "races";
  const past = D.training.sessions.filter((s) => s.date <= TODAY).length;
  sheetDates = tr.dates;
  const pbHtml = pbs.length ? `<div class="pb">${pbs.map((e) => `<div><span>${esc(e.event)} 최고기록</span><b>${esc(e.record)}</b></div>`).join("")}</div>` : "";
  // 세 탭 모두: 항목 이름을 글자마다 나눠 균등 분할(CSS 양쪽 맞춤은 한글 글자 사이를 안 벌림). 낭독기는 .sr 글자를 읽는다
  const lab = (s) => `<span class="eq" aria-hidden="true">${[...s].map((c) => `<span>${c}</span>`).join("")}</span><span class="sr">${s}</span>`;
  const raceTop = `<h3>대회 참가 ${list.filter(joined).length}회</h3>`;
  const raceList = rows ? `<table class="rec"><thead><tr><th>날짜</th><th>대회</th><th>기록</th></tr></thead><tbody>${rows}</tbody></table>`
      : '<p class="muted">참가한 정기대회가 없습니다.</p>';
  const trainHtml = `<h3>정기훈련 출석 ${tr.dates.length}회${D.demo ? " (예시)" : ""}${tab === "training" && past ? ` <small class="muted">/ 지금까지 훈련 ${past}회</small>` : ""}</h3>
    ${tab === "training"
      ? `<div class="qbar q5" role="group" aria-label="출석일 보기">${[tr.dates.length, ...tr.q].map((n, i) =>
          `<button type="button" data-sq="${i}" aria-pressed="${i === 0}"><b>${n}</b><span>${i ? `${i}분기` : "전체"}</span></button>`).join("")}</div>`
      : `<div class="qbar">${tr.q.map((n, i) => `<div><b>${n}</b><span>${i + 1}분기</span></div>`).join("")}</div>`}`; // 회원 탭: 분기별 횟수만(날짜 없음)
  $("#sheet-body").innerHTML = `
    <div class="grip" aria-hidden="true"></div>
    <div class="sheet-head">${avatar(m)}
      <div><h2 id="sheet-title">${esc(m.name)}</h2><p>${[genTxt(m.gen), m.gender].filter(Boolean).map(esc).join(" / ")}</p></div>
      <button class="close" type="button" data-close aria-label="닫기">×</button></div>
    <dl class="kv">
      <dt>${lab("연락처")}</dt><dd>${t ? `<a href="tel:${esc(t)}">${esc(m.phone)}</a>` : "-"}</dd>
      ${showRace && showTrain ? `<dt>${lab("생년월일")}</dt><dd>${esc(birth)}</dd>` : ""}
      ${showRace && showTrain ? `<dt>${lab("주소")}</dt><dd>${esc(m.addr || "-")}</dd>` : ""}
    </dl>
    ${showRace && showTrain // 회원 탭: 가운데 대회 기록(날짜·대회·기록)만 스크롤, 위 최고기록·아래 훈련 출석은 고정
      ? `<div class="sheet-fix">${raceTop}</div><div class="sheet-scroll">${list.some(joined) ? `<ul class="race-names">${list.filter(joined).map((e) => `<li>${esc(e.race)}</li>`).join("")}</ul>` : '<p class="muted">참가한 정기대회가 없습니다.</p>'}</div><div class="sheet-foot">${trainHtml}</div>`
      : showRace // 대회 탭: 제목·최고기록은 고정, 날짜·대회·기록 표만 스크롤
        ? `<div class="sheet-fix">${raceTop}${pbHtml}</div><div class="sheet-scroll">${raceList}</div>`
        : /* 훈련 탭: 출석 날짜만 스크롤 */ `<div class="sheet-fix">${trainHtml}</div><div class="sheet-scroll" id="att-list">${attList(0)}</div>`}
  `; // 이름·연락처는 고정, 참가 현황만 스크롤
  const dlg = $("#sheet");
  opener = from || null;
  if (!dlg.open) {
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", ""); // 구형 iOS
    history.pushState({ sheet: 1 }, ""); // 폰 '뒤로' 버튼으로 시트만 닫히게
  }
  $("#sheet-body").classList.toggle("both", showRace && showTrain);
  $("#sheet-body").scrollTop = 0;
  $("#sheet-body .sheet-scroll").scrollTop = 0;
}
function closeSheet() {
  const dlg = $("#sheet");
  if (typeof dlg.close === "function") dlg.close(); else { dlg.removeAttribute("open"); dlg.dispatchEvent(new Event("close")); }
}

/* ---------- 라우팅·이벤트 ---------- */
const VIEWS = { home: viewHome, notice: viewNotice, schedule: viewSchedule, races: viewRaces, training: viewTraining, members: viewMembers };
function current() {
  const h = location.hash.slice(1);
  return has(VIEWS, h) ? h : "home"; // 주소 없이 열거나 예전 주소(#settle, #reports)는 홈으로
}
// refocus: 다시 그린 뒤 포커스를 돌려줄 요소의 선택자(칩·대회 카드)
function render(focusMain, refocus) {
  if (!D) return;
  TODAY = today();
  const tab = current();
  for (const a of document.querySelectorAll("#tabs a")) a.setAttribute("aria-current", a.dataset.tab === tab ? "page" : "false");
  $("#main").innerHTML = (D.demo && tab !== "training" ? '<p class="demo">미리보기용 <b>예시</b> 데이터(훈련 출석·대회 기록·공지)가 들어 있습니다.</p>' : "") + VIEWS[tab]();
  document.title = "원마클";
  document.body.classList.toggle("home", tab === "home"); // 홈에서만 맨 밑에 엠블럼
  for (const c of document.querySelectorAll('.chips [aria-pressed="true"]')) c.scrollIntoView({ block: "nearest", inline: "center" });
  const el = refocus && $(refocus);
  if (el) el.focus({ preventScroll: true });
  else if (focusMain) $("#main").focus({ preventScroll: true });
  setTopH();
}

// 버튼을 눌러 목록이 바뀌면, 내려가 있던 화면을 목록 첫 줄로 (고정 영역들 바로 아래)
function toListTop() {
  const sticks = [...document.querySelectorAll("#main .stick")];
  const list = sticks.length && sticks[sticks.length - 1].nextElementSibling;
  if (!list) return;
  const y = list.getBoundingClientRect().top + scrollY - $(".top").offsetHeight - sticks.reduce((a, s) => a + s.offsetHeight, 0);
  if (scrollY > y) scrollTo(0, y);
}
// 로고 줄 높이, 일정 탭 제목 높이(월 버튼이 그 바로 아래에 붙도록)
function setTopH() {
  const st = document.documentElement.style;
  st.setProperty("--top-h", `${$(".top").offsetHeight}px`);
  const h = $(".s-head");
  if (h) st.setProperty("--head-h", `${h.offsetHeight}px`);
}

// 새 탭 화면이 민 방향으로 미끄러져 들어온다. 위 로고 줄과 아래 탭 버튼은 그대로
let slides = [];
function slideIn(dir) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; // 폰에서 '동작 줄이기'를 켠 사람
  const root = document.documentElement.classList;
  for (const s of slides) s.cancel();
  root.add("sliding");
  slides = [$("#main"), $("#foot"), $(".h-club")].map((el) =>
    el.animate([{ transform: `translateX(${dir * 100}vw)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .7, .2, 1)" }));
  slides[0].onfinish = () => { root.remove("sliding"); };
}

function setupTabs() {
  setTopH();
  addEventListener("resize", setTopH);
  $("#tabs").innerHTML = TABS.map(([k, label]) => `<a href="#${k}" data-tab="${k}">${ICON[k]}<span>${label}</span></a>`).join("");
  addEventListener("hashchange", () => {
    if (location.hash === shownHash) return; // 첫 뒤로가기: 보던 탭 그대로
    shownHash = location.hash;
    scrollTo(0, 0); render(true);
  });
  // 첫 뒤로가기는 화면을 바꾸지 않고 안내만, 한 번 더 누르면 나간다
  addEventListener("popstate", () => {
    if (!(history.state && history.state.base) || sheet.open) return;
    history.replaceState({ base: 1 }, "", shownHash || location.pathname + location.search);
    toast("한 번 더 누르면 나갑니다");
  });
  // 뒤로가기 2번이면 나가게: 기록은 [들어온 화면, 지금 탭] 두 칸만. 탭을 옮기면 둘째 칸을 바꿔 쓴다
  if (!history.state) {
    history.replaceState({ base: 1 }, "");
    history.pushState({ tab: 1 }, "");
  }
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest('a[href^="#"]');
    if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    if (a.dataset.pick) state.race = a.dataset.pick; // 홈의 다음 대회 → 그 대회 참가자 바로
    if (a.getAttribute("href") === location.hash) { scrollTo(0, 0); return; }
    if (history.state && history.state.tab) history.replaceState({ tab: 1 }, "", a.getAttribute("href"));
    else history.pushState({ tab: 1 }, "", a.getAttribute("href")); // 첫 칸으로 돌아와 있으면 다시 한 칸 쌓기
    shownHash = location.hash;
    scrollTo(0, 0);
    render(true);
  });
  // 옆으로 밀면 옆 탭으로. 화면 양 끝 30px은 폰의 뒤로가기 몫, 월 버튼·대회 카드 줄은 자기 스크롤 몫
  let from = null;
  addEventListener("touchstart", (ev) => {
    const t = ev.touches[0];
    const skip = ev.touches.length > 1 || sheet.open || (window.visualViewport && visualViewport.scale > 1.01)
      || t.clientX < 30 || t.clientX > innerWidth - 30 || ev.target.closest(".chips, .race-row, .tabs, input, select");
    from = skip ? null : { x: t.clientX, y: t.clientY, at: ev.timeStamp };
  }, { passive: true });
  addEventListener("touchcancel", () => { from = null; });
  addEventListener("touchend", (ev) => {
    if (!from) return;
    const t = ev.changedTouches[0], dx = t.clientX - from.x, dy = t.clientY - from.y, ms = ev.timeStamp - from.at;
    from = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < 2 * Math.abs(dy) || ms > 600) return; // 짧거나 비스듬하거나 느리면 무시
    const next = TABS[TABS.findIndex(([k]) => k === current()) + (dx < 0 ? 1 : -1)];
    if (!next) return;
    $(`#tabs [data-tab="${next[0]}"]`).click(); // 탭 버튼을 누른 것과 똑같이
    slideIn(dx < 0 ? 1 : -1);
  }, { passive: true });
}

document.addEventListener("click", (ev) => {
  const t = ev.target.closest("button, [data-close]");
  if (!t) {
    if (ev.target === $("#sheet")) closeSheet(); // 바깥(어두운 곳) 누르면 닫기
    return;
  }
  if (t.dataset.name) openPerson(t.dataset.name, t);
  else if (t.dataset.sq !== undefined) { // 훈련 상세: 전체/분기 출석일
    for (const b of document.querySelectorAll("[data-sq]")) b.setAttribute("aria-pressed", String(b === t));
    $("#att-list").innerHTML = attList(+t.dataset.sq);
    $("#att-list").scrollTop = 0;
  }
  else if (t.dataset.close !== undefined) closeSheet();
  else if (t.dataset.month) { state.month = t.dataset.month; render(false, `[data-month="${CSS.escape(state.month)}"]`); toListTop(); }
  else if (t.dataset.q) { state.q = +t.dataset.q; render(false, `[data-q="${state.q}"]`); toListTop(); }
  else if (t.dataset.race !== undefined) {
    const r = t.dataset.race;
    state.race = r && r !== state.race ? r : null; // 같은 대회를 다시 누르면 전체로
    const left = $(".race-row")?.scrollLeft || 0; // 다시 그려도 대회 카드 줄이 맨 앞으로 돌아가지 않게
    render(false, r ? `.race-card[data-race="${CSS.escape(r)}"]` : ".race-card");
    const keep = () => {
      const row = $(".race-row");
      if (!row) return;
      row.scrollLeft = left;
      // 그래도 누른 카드가 화면 밖이면 그 카드가 보이게 (휴대폰 브라우저마다 그리는 시점이 달라서)
      const c = row.querySelector('[aria-pressed="true"]');
      if (!c) return;
      const a = row.getBoundingClientRect(), b = c.getBoundingClientRect();
      if (b.left < a.left || b.right > a.right) row.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
    };
    keep();
    requestAnimationFrame(keep);
    setTimeout(keep, 120);
    toListTop();
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id !== "q") return;
  state.query = ev.target.value;
  updateMembers();
});

const sheet = $("#sheet");
sheet.addEventListener("close", () => {
  if (history.state && history.state.sheet) history.back();
  if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  opener = null;
});
addEventListener("popstate", () => { if (sheet.open) closeSheet(); });

let loadSeq = 0;
async function loadYear(y) {
  const seq = ++loadSeq; // 연도를 빨리 바꿔도 마지막 것만 그린다
  const data = await getJSON(`data/${y}.json`);
  if (seq !== loadSeq) return;
  D = data;
  IDX = buildIndex(D);
  state.month = null; state.q = null; state.race = null;
  $("#foot").textContent = `${D.year}년 자료 / ${D.updated} 갱신`;
  render();
}

// 휴대폰·카톡 브라우저가 예전 화면을 붙들고 있으면, 새 버전을 받아 한 번만 다시 연다
async function checkUpdate() {
  try {
    const mine = (document.querySelector('script[src*="app.js"]')?.src.match(/v=(\w+)/) || [])[1];
    const html = await (await fetch(location.pathname + "?_=" + Date.now(), { cache: "no-store" })).text();
    const live = (html.match(/app\.js\?v=(\w+)/) || [])[1];
    if (!mine || !live || mine === live || sessionStorage.getItem("upd") === live) return;
    sessionStorage.setItem("upd", live); // 다시 열어도 같으면 또 열지 않음(무한 새로고침 방지)
    await fetch(location.pathname, { cache: "reload" }); // 저장해 둔 첫 화면도 새것으로 바꿔 둔다
    location.reload();
  } catch (e) { /* 인터넷이 끊기면 지금 화면 그대로 */ }
}
addEventListener("pageshow", checkUpdate);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(); }); // 홈 화면 앱을 다시 켰을 때

(async function init() {
  setupTabs();
  const sel = $("#year");
  try {
    const info = await getJSON("data/years.json");
    sel.innerHTML = info.years.map((y) => `<option value="${esc(y)}">${esc(y)}년</option>`).join("");
    sel.value = info.current;
    let shown = String(info.current);
    sel.addEventListener("change", async () => {
      try { await loadYear(sel.value); shown = sel.value; }
      catch (e) { sel.value = shown; alert("그 연도 자료를 불러오지 못했습니다. 잠시 후 다시 해 주세요."); console.error(e); }
    });
    await loadYear(info.current);
  } catch (e) {
    $("#main").innerHTML = empty("자료를 불러오지 못했습니다.", "잠시 후 새로고침해 주세요. 계속 안 되면 훈련대장에게 알려 주세요.");
    console.error(e);
  }
})();
