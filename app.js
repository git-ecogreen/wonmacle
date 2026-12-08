/* 원마클 훈련방 대시보드: data/<연도>.json 을 읽어 그린다 (보기 전용) */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const WD = "일월화수목금토";
const pad = (n) => String(n).padStart(2, "0");
const now = new Date();
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const toDate = (d) => new Date(d + "T00:00:00");
const md = (d) => { const x = toDate(d); const y = D && x.getFullYear() !== D.year ? `${x.getFullYear()}년 ` : ""; return `${y}${x.getMonth() + 1}월 ${x.getDate()}일 (${WD[x.getDay()]})`; };
const ymdShort = (d) => { const x = toDate(d); return `${String(x.getFullYear()).slice(2)}.${x.getMonth() + 1}.${x.getDate()}`; };
const dday = (d) => Math.round((toDate(d) - toDate(TODAY)) / 86400000);
const genTxt = (g) => (g === null || g === undefined || g === "" ? "" : `${g}기`);
const tel = (p) => String(p || "").replace(/[^0-9+]/g, "");

const ICON = {
  schedule: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  members: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M15.5 5.3a3.3 3.3 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2"/></svg>',
  races: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2"/><circle cx="6.3" cy="8.3" r=".6"/><circle cx="17.7" cy="8.3" r=".6"/><circle cx="6.3" cy="15.7" r=".6"/><circle cx="17.7" cy="15.7" r=".6"/><path d="M9 12h6"/></svg>',
  settle: '<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h7"/></svg>',
  training: '<svg viewBox="0 0 24 24"><circle cx="14" cy="4.5" r="2"/><path d="M6 21l3.5-6 3 2.5 1.5 3.5M9.5 15l1.5-5.5 3.5 1.5 2.5 2.5h3M11 9.5L7.5 9 5 11.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A16.5 16.5 0 0 1 3 5.5a2 2 0 0 1 2-2z"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2"/></svg>',
};
const TABS = [
  ["schedule", "일정"], ["members", "회원"], ["races", "대회"],
  ["settle", "정산"], ["training", "훈련"],
];
// 결산(#reports)은 '정산' 탭 안의 두 번째 화면 (하단 탭 5개 이하 지침)
const MONEY = [["settle", "대회별 정산"], ["reports", "월별 결산"]];
const tabOf = (view) => (view === "reports" ? "settle" : view);
function moneyNav(active) {
  return `<nav class="chips" aria-label="정산 종류">${MONEY.map(([k, label]) =>
    `<a class="chip" href="#${k}"${k === active ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>`;
}


let D = null;          // 현재 연도 데이터
let IDX = null;        // 계산해 둔 색인
const state = { month: null, q: null, query: "" };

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
  const dates = D.training.attend[name] || [];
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
      <span class="p-main"><span class="p-name">${esc(m.name)}</span>${badges ? ` ${badges}` : ""}
        <span class="p-sub">${[genTxt(m.gen), m.gender].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("")}${m.phone ? `<span class="ph">${esc(m.phone)}</span>` : ""}</span></span>
    </button>
    ${t ? `<a class="tel" href="tel:${esc(t)}" aria-label="${esc(m.name)}에게 전화">${ICON.phone}<span class="tel-num">${esc(m.phone)}</span></a>` : ""}
  </li>`;
}
function peopleList(list, badgeFn) {
  if (!list.length) return "";
  return `<ul class="people">${list.map((m) => personRow(m, badgeFn ? badgeFn(m) : "")).join("")}</ul>`;
}
function empty(title, text) {
  return `<div class="empty"><b>${esc(title)}</b>${esc(text)}</div>`;
}
function header(title, sub) {
  return `<h1 class="page">${esc(title)}</h1>${sub ? `<p class="page-sub">${esc(sub)}</p>` : ""}`;
}
const TYPE_CLASS = { "정기대회": "race", "정기훈련": "train", "월례회의": "meet", "행사": "event" };

/* ---------- 화면: 일정 ---------- */
function viewSchedule() {
  const items = D.schedule;
  if (!items.length) return header("월별 일정") + empty("등록된 일정이 없습니다.", "엑셀 '일정' 시트에 입력하면 여기에 나옵니다.");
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
      <div class="bib-strip"><span>다가오는 일정</span><span class="tag ${TYPE_CLASS[next.type] || ""}">${esc(next.type)}</span></div>
      <div class="bib-num${n === 0 ? " today" : ""}">${n === 0 ? "오늘" : "D-" + n}</div>
      <div class="bib-info"><b>${esc(next.title)}</b>
        <span>${esc(md(next.date))}${next.time ? " " + esc(next.time) : ""}</span>
        ${next.place ? `<span>${esc(next.place)}</span>` : ""}</div>
    </section>`;
  }
  const chips = months.map((m) => {
    const [y, mo] = m.split("-");
    const cnt = items.filter((x) => x.date.startsWith(m)).length;
    return `<button class="chip" type="button" data-month="${m}" aria-pressed="${m === state.month}">${y !== String(D.year) ? y.slice(2) + "년 " : ""}${+mo}월<small>${cnt}</small></button>`;
  }).join("");
  const list = items.filter((x) => x.date.startsWith(state.month)).map((x) => {
    const d = toDate(x.date);
    const cls = [x.date < TODAY ? "past" : "", x.date === TODAY ? "is-today" : ""].filter(Boolean).join(" ");
    return `<li class="${cls}">
      <div class="day${d.getDay() === 0 ? " sun" : ""}"><b>${d.getDate()}</b><span>${WD[d.getDay()]}요일</span></div>
      <div><span class="ev-type ${TYPE_CLASS[x.type] || ""}">${esc(x.type)}</span>
        <span class="ev-title">${esc(x.title)}</span>
        <span class="ev-meta">${[x.time, x.place].filter(Boolean).map(esc).join("  ")}</span>
        ${x.memo ? `<span class="ev-memo">${esc(x.memo)}</span>` : ""}</div>
    </li>`;
  }).join("");
  return header("월별 일정", "정기대회, 정기훈련, 월례회의 등 단체 일정") + bib +
    `<div class="chips" role="group" aria-label="월 선택">${chips}</div><ul class="agenda">${list}</ul>`;
}

/* ---------- 화면: 회원명부 ---------- */
function viewMembers() {
  const q = state.query.trim();
  const list = D.members.filter((m) => !q || m.name.includes(q) || genTxt(m.gen).includes(q) || tel(m.phone).includes(tel(q) || "\u0000"));
  return header("회원명부", "이름을 누르면 자세한 내용을 볼 수 있습니다") +
    `<div class="toolbar"><input class="search" id="q" type="search" placeholder="이름·기수·전화번호 찾기" value="${esc(state.query)}" aria-label="회원 찾기">
     <span class="count">${list.length}명</span></div>` +
    (list.length ? peopleList(list) : empty("찾는 회원이 없습니다.", "이름을 다시 확인해 주세요."));
}

/* ---------- 화면: 대회참가현황 ---------- */
function viewRaces() {
  const races = [...D.races].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const cards = races.map((r) => {
    const n = D.entries.filter((e) => e.race === r.name && joined(e)).length;
    const done = r.date && r.date < TODAY;
    return `<div class="race-card${done ? " done" : ""}"><b>${esc(r.name)}</b>
      <span>${r.date ? esc(ymdShort(r.date)) : "날짜 미정"} / ${n}명 ${done ? "참가" : "신청"}</span></div>`;
  }).join("");
  const people = D.members
    .map((m) => ({ m, list: (IDX.entriesBy.get(m.name) || []).filter(joined) }))
    .filter((x) => x.list.length)
    .sort((a, b) => b.list.length - a.list.length || a.m.name.localeCompare(b.m.name, "ko"));
  return header("대회참가현황", "정기대회에 참가한 회원입니다. 이름을 누르면 대회 기록을 볼 수 있습니다") +
    (cards ? `<div class="race-row">${cards}</div>` : "") +
    `<h2 class="sec">참가 회원 ${people.length}명</h2>` +
    (people.length
      ? peopleList(people.map((x) => x.m), (m) => `<span class="badge big">${(IDX.entriesBy.get(m.name) || []).filter(joined).length}회</span>`)
      : empty("아직 참가한 회원이 없습니다.", "참가신청 시트에 입력하면 나옵니다."));
}

/* ---------- 화면: 정산요약문구 / 결산문구 ---------- */
function noteBlock(title, sub, text, open) {
  return `<details class="note"${open ? " open" : ""}>
    <summary><span class="note-title"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</span></summary>
    <pre>${esc(text)}</pre>
    <div class="note-actions"><button class="btn" type="button" data-copy>${ICON.copy}<span>문구 복사</span></button></div>
  </details>`;
}
function viewSettle() {
  const ran = (x) => !x.date || x.date <= TODAY;
  // 끝난 대회(최근 순) 먼저, 다가오는 대회는 그 아래(가까운 순)
  const list = [...D.settlements].sort((a, b) => ran(b) - ran(a) || (ran(a) ? (b.date || "").localeCompare(a.date || "") : a.date.localeCompare(b.date)));
  const firstOpen = (list[0] || {}).race;
  return header("정산", "대회별 정산과 모임통장 월별 결산") + moneyNav("settle") +
    (list.length ? `<div class="notes">${list.map((x) => noteBlock(x.race, x.date ? md(x.date) + (x.date > TODAY ? " 예정" : "") : "", x.text, x.race === firstOpen)).join("")}</div>`
      : empty("정산 문구가 없습니다.", "대회별정산 시트에 대회를 입력하면 나옵니다."));
}
function viewReports() {
  const list = [...D.reports].sort((a, b) => b.month.localeCompare(a.month));
  return header("정산", "대회별 정산과 모임통장 월별 결산") + moneyNav("reports") +
    (list.length ? `<div class="notes">${list.map((x, i) => {
      const [y, m] = x.month.split("-");
      return noteBlock(`${y}년 ${+m}월 결산`, "", x.text, i === 0);
    }).join("")}</div>` : empty("결산 문구가 없습니다.", "통장거래내역에 거래를 입력하면 달마다 만들어집니다."));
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
    .sort((a, b) => b.n - a.n || a.m.name.localeCompare(b.m.name, "ko"));
  const sum = people.reduce((a, x) => a + x.n, 0);
  return header("정기훈련 참가현황", "분기마다 한 번이라도 참석한 회원입니다") +
    (D.demo ? `<p class="demo">지금 보이는 출석은 화면 확인용 <b>예시</b>입니다. 실제 출석부 기록이 아닙니다.</p>` : "") +
    `<div class="chips" role="group" aria-label="분기 선택">${chips}</div>
    <div class="stats">
      <div class="stat"><b>${people.length}명</b><span>참석 회원</span></div>
      <div class="stat"><b>${total}회</b><span>훈련 일정</span></div>
      <div class="stat"><b>${people.length ? (sum / Math.max(1, total)).toFixed(1) : 0}명</b><span>회당 평균</span></div>
    </div>` +
    (people.length
      ? peopleList(people.map((x) => x.m), (m) => `<span class="badge big">${attendIn(m.name, state.q)}회</span>`)
      : empty(`${state.q}분기 출석 기록이 없습니다.`, "출석부 시트에 O를 입력하면 나옵니다."));
}

/* ---------- 상세 시트 ---------- */
function openPerson(name) {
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
  $("#sheet-body").innerHTML = `
    <div class="grip" aria-hidden="true"></div>
    <div class="sheet-head">${avatar(m)}
      <div><h2 id="sheet-title">${esc(m.name)}</h2><p>${[genTxt(m.gen), m.gender].filter(Boolean).map(esc).join(" / ")}</p></div>
      <button class="close" type="button" data-close aria-label="닫기">×</button></div>
    <dl class="kv">
      <dt>연락처</dt><dd>${t ? `<a href="tel:${esc(t)}">${esc(m.phone)}</a>` : "-"}</dd>
      <dt>생년월일</dt><dd>${esc(birth)}</dd>
    </dl>
    <h3>대회 참가 ${list.filter(joined).length}회</h3>
    ${pbs.length ? `<div class="pb">${pbs.map((e) => `<div><span>${esc(e.event)} 최고기록</span><b>${esc(e.record)}</b></div>`).join("")}</div>` : ""}
    ${rows ? `<table class="rec"><thead><tr><th>날짜</th><th>대회</th><th>기록</th></tr></thead><tbody>${rows}</tbody></table>`
      : '<p class="muted">참가한 정기대회가 없습니다.</p>'}
    <h3>정기훈련 출석 ${tr.dates.length}회${D.demo ? " (예시)" : ""}</h3>
    <div class="qbar">${tr.q.map((n, i) => `<div><b>${n}</b><span>${i + 1}분기</span></div>`).join("")}</div>
    ${tr.dates.length ? `<div class="dates">${tr.dates.map((d) => `<span>${esc(ymdShort(d))}</span>`).join("")}</div>` : ""}
  `;
  const dlg = $("#sheet");
  if (!dlg.open) dlg.showModal();
  $("#sheet-body").scrollTop = 0;
}

/* ---------- 라우팅·이벤트 ---------- */
const VIEWS = { schedule: viewSchedule, members: viewMembers, races: viewRaces, settle: viewSettle, training: viewTraining, reports: viewReports };
function current() {
  const h = location.hash.slice(1);
  return VIEWS[h] ? h : "schedule";
}
function render(focus) {
  const tab = current();
  for (const a of document.querySelectorAll("#tabs a")) a.setAttribute("aria-current", a.dataset.tab === tabOf(tab) ? "page" : "false");
  $("#main").innerHTML = (D.demo && tab !== "training" ? '<p class="demo">미리보기용 <b>예시</b> 데이터(훈련 출석·대회 기록)가 들어 있습니다.</p>' : "") + VIEWS[tab]();
  document.title = `원마클 훈련방 | ${(MONEY.find((t) => t[0] === tab) || TABS.find((t) => t[0] === tab))[1]}`;
  if (focus) $("#main").focus({ preventScroll: true });
}

function setupTabs() {
  $("#tabs").innerHTML = TABS.map(([k, label]) => `<a href="#${k}" data-tab="${k}">${ICON[k]}<span>${label}</span></a>`).join("");
  addEventListener("hashchange", () => { scrollTo(0, 0); render(true); });
}

document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("button, [data-close]");
  if (!t) {
    if (ev.target === $("#sheet")) $("#sheet").close(); // 바깥(어두운 곳) 누르면 닫기
    return;
  }
  if (t.dataset.name) openPerson(t.dataset.name);
  else if (t.dataset.close !== undefined) $("#sheet").close();
  else if (t.dataset.month) { state.month = t.dataset.month; render(); }
  else if (t.dataset.q) { state.q = +t.dataset.q; render(); }
  else if (t.dataset.copy !== undefined) {
    const text = t.closest("details").querySelector("pre").textContent;
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = Object.assign(document.createElement("textarea"), { value: text }); document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    t.classList.add("done"); t.querySelector("span").textContent = "복사했습니다";
    setTimeout(() => { t.classList.remove("done"); t.querySelector("span").textContent = "문구 복사"; }, 2000);
  }
});
document.addEventListener("input", (ev) => {
  if (ev.target.id !== "q") return;
  state.query = ev.target.value;
  const pos = ev.target.selectionStart;
  render();
  const q = $("#q"); q.focus(); q.setSelectionRange(pos, pos);
});

async function loadYear(y) {
  D = await getJSON(`data/${y}.json`);
  IDX = buildIndex(D);
  state.month = null; state.q = null;
  $("#foot").textContent = `${D.year}년 자료 / ${D.updated} 갱신`;
  render();
}

(async function init() {
  setupTabs();
  try {
    const info = await getJSON("data/years.json");
    const sel = $("#year");
    sel.innerHTML = info.years.map((y) => `<option value="${y}">${y}년</option>`).join("");
    sel.value = info.current;
    sel.addEventListener("change", () => loadYear(sel.value));
    await loadYear(info.current);
  } catch (e) {
    $("#main").innerHTML = empty("자료를 불러오지 못했습니다.", "잠시 후 새로고침해 주세요. 계속 안 되면 훈련대장에게 알려 주세요.");
    console.error(e);
  }
})();
