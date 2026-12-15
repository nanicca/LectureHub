/* =========================================================================
 *  app.js  —  data.js 내용을 화면에 그려주는 코드.
 *  보통은 수정할 필요 없습니다. (내용 수정은 data.js 에서)
 * ========================================================================= */

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// 차시 이름: data.js의 "표시" 값이 있으면 그것을, 없으면 "N차시"
const label = (c) => c.표시 || `${c.번호}차시`;
// 프롬프트 안의 [고칠 부분]을 주황색으로 강조
const mark = (s) => esc(s).replace(/\[([^\]\n]*)\]/g,'<span class="fill">[$1]</span>');

/* ---------- 공개 잠금 ----------
 *  data.js 회차목록의 '공개일'(없으면 강의일자) 전에는 그 날 내용을 잠급니다.
 *  강사 미리보기: 주소 끝에 ?preview=1 (끄기: ?preview=0) */
const qs = new URLSearchParams(location.search);
if (qs.get("preview") === "1") localStorage.setItem("preview", "1");
if (qs.get("preview") === "0") localStorage.removeItem("preview");
const isPreview = () => localStorage.getItem("preview") === "1";
const todayStr = () => {
  const t = new Date();
  return `${t.getFullYear()}.${String(t.getMonth() + 1).padStart(2, "0")}.${String(t.getDate()).padStart(2, "0")}`;
};
const openDate = (x) => x.공개일 || x.강의일자 || "";
const isLocked = (x) => !!x && !isPreview() && openDate(x) > todayStr();
const lockBox = (x) => `
  <div class="locked">
    <div class="lock-ico">🔒</div>
    <h3>${x.회차}일차 내용은 ${esc(openDate(x))}에 공개됩니다</h3>
    <p>강의 당일에 이 화면에서 바로 열려요.</p>
    <a class="btn" href="index.html">지금 열린 강의로 가기</a>
  </div>`;

/* ---------- 메인 페이지 렌더 ---------- */
function renderIndex() {
  const d = 강의정보;

  // 회차 탭 (?r=2 처럼 주소로도 열림, 없으면 마지막 회차)
  const rq = parseInt(new URLSearchParams(location.search).get("r"), 10);
  const today = todayStr();
  const opened = d.회차목록.filter((x) => !isLocked(x));
  const upcoming = opened.find((x) => (x.강의일자 || "") >= today);
  const r = d.회차목록.find((x) => x.회차 === rq) || upcoming || opened[opened.length - 1] || d.회차목록[0];
  document.getElementById("회차탭").innerHTML = d.회차목록
    .map((x) => `<a href="index.html?r=${x.회차}" class="${x === r ? "active" : ""}${isLocked(x) ? " is-locked" : ""}"${x === r ? ' aria-current="page"' : ""}>${isLocked(x) ? "🔒 " : ""}${x.회차}일차 <small>${esc(x.강의일자)}</small></a>`)
    .join("");

  // 강의 시작 전 준비사항 (회차를 지정하면 그 날에만)
  const prep = document.getElementById("시작안내");
  const pv = (d.시작안내 || []).filter((p) => !p.회차 || p.회차 === r.회차);
  if (prep && pv.length) {
    prep.hidden = false;
    prep.innerHTML = pv.map((p) => `
      <h2 class="section-title">${esc(p.제목 || "강의 시작 전 준비사항")}</h2>
      ${p.설명 ? `<p class="section-sub">${esc(p.설명)}</p>` : ""}
      ${p.이미지 ? `<a href="${esc(p.이미지)}" target="_blank" rel="noopener"><img src="${esc(p.이미지)}" alt="${esc(p.제목 || "")}"></a>` : ""}
      ${p.링크 ? `<a class="btn prep-btn" href="${esc(p.링크)}" target="_blank" rel="noopener">${esc(p.버튼 || "바로 열기")} ↗</a>` : ""}`).join("");
  }

  // 헤더
  setText("강의명", r.강의명);
  setText("부제", r.부제);
  setText("강의일자", r.강의일자);
  setText("소개", d.소개);

  // 강사 소개
  const tags = d.강사.소속.map((s) => `<span class="tag">${esc(s)}</span>`).join("");
  const blog = d.강사.블로그
    ? `<a class="blog" href="${esc(d.강사.블로그)}" target="_blank" rel="noopener">블로그 ↗</a>`
    : "";
  const intro = d.강사.소개링크
    ? `<a class="blog" href="${esc(d.강사.소개링크)}" target="_blank" rel="noopener">👩‍🏫 강사 소개 ↗</a>`
    : "";
  document.getElementById("강사").innerHTML = `
    <div class="name">${esc(d.강사.이름)} <span>강사</span></div>
    <div class="tags">${tags}</div>
    ${intro}${blog}`;

  // 잠긴 날: 차시·자료 대신 안내만
  if (isLocked(r)) {
    document.getElementById("차시목록").innerHTML = lockBox(r);
    const fs = document.getElementById("자료섹션");
    if (fs) fs.style.display = "none";
    return;
  }

  // 차시 카드
  document.getElementById("차시목록").innerHTML = d.차시
    .filter((c) => c.회차 === r.회차)
    .map(
      (c) => `
      <a class="card" href="session.html?n=${c.번호}">
        <span class="num">${esc(label(c))}</span>
        <h3>${esc(c.제목)}</h3>
        <p>${esc(c.한줄설명 || "")}</p>
        <span class="go">열기 →</span>
      </a>`
    )
    .join("");

  // 자료
  const filesEl = document.getElementById("자료목록");
  const files = (d.자료 || []).filter((f) => f.회차 === r.회차);
  if (files.length === 0) {
    document.getElementById("자료섹션").style.display = "none";
  } else {
    filesEl.innerHTML = files
      .map(
        (f) => `
        <div class="file">
          ${f.이미지
            ? `<a href="${esc(f.이미지)}" target="_blank" rel="noopener"><img src="${esc(f.이미지)}" alt="QR" style="width:76px;height:76px;border-radius:8px;object-fit:contain;background:#fff;border:1px solid var(--border)"></a>`
            : `<span class="ico">📄</span>`}
          <div>
            <div class="name">${esc(f.이름)}</div>
            <div class="desc">${esc(f.설명 || "")}</div>
          </div>
          <a class="btn" href="${esc(f.링크)}" target="_blank" rel="noopener"${f.다운로드 ? ` download="${esc(f.다운로드)}"` : ""}>${esc(f.버튼 || "다운로드")}</a>
        </div>`
      )
      .join("");
  }
}

/* ---------- 세션(강의안) 페이지 렌더 ---------- */
function renderSession() {
  const d = 강의정보;
  const n = parseInt(new URLSearchParams(location.search).get("n"), 10) || 1;
  const c = d.차시.find((x) => x.번호 === n);
  // 같은 회차 안에서만 이동
  const r = c && d.회차목록.find((x) => x.회차 === c.회차);
  const list = d.차시.filter((x) => c && x.회차 === c.회차);
  const idx = list.indexOf(c);

  document.title = `${c ? label(c) + " · " + c.제목 : "강의안"}`;

  if (!c) {
    document.getElementById("세션본문").innerHTML =
      '<p>해당 차시를 찾을 수 없습니다. <a href="index.html">목록으로</a></p>';
    return;
  }
  if (isLocked(r)) {
    document.title = `${r.회차}일차 · 공개 전`;
    document.getElementById("상단네비").innerHTML = '<a class="home" href="index.html">← 목록</a>';
    document.getElementById("세션히어로").innerHTML = "";
    document.getElementById("세션본문").innerHTML = lockBox(r);
    return;
  }

  // 상단 네비 (전체 차시)
  const nav = list
    .map(
      (x) =>
        `<a href="session.html?n=${x.번호}" class="${x.번호 === n ? "active" : ""}">${esc(label(x))}</a>`
    )
    .join("");
  document.getElementById("상단네비").innerHTML =
    `<a class="home" href="index.html?r=${c.회차}">← ${c.회차}일차 목록</a>` + nav;

  // 히어로
  document.getElementById("세션히어로").innerHTML = `
    <div class="wrap">
      <div class="eyebrow">${c.회차}일차 · ${esc(label(c))} · ${esc(r.강의명)}</div>
      <h1>${esc(c.제목)}</h1>
      <div class="meta">강사 ${esc(d.강사.이름)} · ${esc(r.강의일자)}</div>
    </div>`;

  // 본문
  let html = "";

  // 학습목표
  if (c.목표 && c.목표.length) {
    html += `<div class="goals"><h4>학습 목표</h4><ul>${c.목표
      .map((g) => `<li>${esc(g)}</li>`)
      .join("")}</ul></div>`;
  }

  // 빠른 이동 바
  const quick = (c.섹션 || [])
    .map((s, i) => `<a href="#sec-${i}">${esc(s.제목)}</a>`)
    .join("");
  if (quick) html += `<div class="quicknav">${quick}</div>`;

  // 섹션들
  // 표·체크리스트가 잇달아 나오면 넓은 화면에서 두 개씩 나란히 (홀수면 마지막은 한 줄 전체)
  const isInfo = (s) => s && !s.넓게 && (s.type === "표" || s.type === "체크리스트");
  const secs = c.섹션 || [];
  const half = secs.map(() => false);
  for (let i = 0; i < secs.length - 1; i++) {
    if (isInfo(secs[i]) && isInfo(secs[i + 1])) { half[i] = half[i + 1] = true; i++; }
  }
  secs.forEach((s, i) => {
    html += `<section class="block${half[i] ? " half" : ""}" id="sec-${i}">${s.표시 ? `<span class="when${s.색 === "없음" ? " no" : ""}">${esc(s.표시)}</span>` : ""}<h2>${esc(s.제목)}</h2>`;

    if (s.설명 && s.type !== "실습") html += `<p class="lead">${esc(s.설명)}</p>`;

    if (s.type === "문단") {
      html += `<p class="para">${esc(s.내용)}</p>`;
    } else if (s.type === "카드") {
      // 번호 카드: 항목 [{제목, 내용, 강조, 배지}] · 번호: false 면 숫자 없음
      html += `<div class="icards${s.칸 === 2 ? " cols-2" : ""}">${s.항목
        .map((it, k) => `<div class="icard${it.강조 ? " hl" : ""}">
          ${it.배지 ? `<span class="badge">${esc(it.배지)}</span>` : ""}
          ${s.번호 === false ? "" : `<span class="no">${k + 1}</span>`}
          <h3>${esc(it.제목)}</h3>${it.내용 ? `<p>${esc(it.내용)}</p>` : ""}</div>`)
        .join("")}</div>`;
    } else if (s.type === "포인트") {
      html += `<div class="point-box"><div class="big">${esc(s.내용)}</div>${s.보충 ? `<div class="small">${esc(s.보충)}</div>` : ""}</div>`;
    } else if (s.type === "표") {
      html += `<table><thead><tr>${s.헤더
        .map((h) => `<th>${esc(h)}</th>`)
        .join("")}</tr></thead><tbody>${s.행
        .map((r) => `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`;
    } else if (s.type === "실습") {
      if (s.설명) html += `<p>${esc(s.설명)}</p>`;
      // 파일: {제목, 설명, 목록[{주소, 이름, 라벨, 설명}]} 이면 실습 위에 내려받기 상자
      if (s.파일) html += `<div class="file-box"><b>${esc(s.파일.제목)}</b>${s.파일.설명 ? `<p>${esc(s.파일.설명)}</p>` : ""}<div class="fs">${s.파일.목록.map((f) => `<div><a href="${esc(f.주소)}" download="${esc(f.이름)}">⬇ ${esc(f.라벨)} 내려받기</a><span>${esc(f.설명 || "")}</span></div>`).join("")}</div></div>`;
      // 경고: {제목, 항목, 내용} 이면 빨간 경고 상자
      if (s.경고) html += `<div class="danger-alert"><span class="ic">🚨</span><div><b>${esc(s.경고.제목)}</b><div class="xs">${(s.경고.항목 || []).map((x) => `<span>✕ ${esc(x)}</span>`).join("")}</div><p>${esc(s.경고.내용 || "")}</p></div></div>`;
      // 캔버스: true 면 실습 맨 앞에 "캔버스 먼저 켜기" 알림
      if (s.캔버스) html += `<div class="canvas-alert"><span class="ic">🔔</span><div><b>시작 전에! 제미나이에서 캔버스(Canvas)부터 켜세요</b><p>입력창의 <em>도구</em> → <em>Canvas</em> 선택 → 켜진 표시 확인 → 그다음 프롬프트 붙여넣기</p></div></div>`;
      // 이렇게 하세요 (순서 칩)
      if (s.방법 && s.방법.length) html += `<ol class="steps-inline">${s.방법.map((m) => `<li>${esc(m)}</li>`).join("")}</ol>`;
      // 프롬프트가 여러 개면 가로로 배치 (가로: false 면 세로, 숫자면 칸 수 지정)
      const n = s.프롬프트.length;
      const cols = s.가로 === false ? 1 : (typeof s.가로 === "number" ? s.가로 : Math.min(n, 3));
      html += `<div class="prompts cols-${cols}">`;
      s.프롬프트.forEach((p) => {
        html += `<div class="prompt">
          <span class="label">${esc(p.라벨 || "프롬프트")}</span>
          <pre>${mark(p.내용)}</pre>
          <button class="copy-btn" data-copy="${encodeURIComponent(p.내용)}">📋 복사</button>
        </div>`;
      });
      html += `</div>`;
    } else if (s.type === "체크리스트") {
      html += `<ul class="checklist">${s.항목
        .map((it) => `<li>${esc(it)}</li>`)
        .join("")}</ul>`;
    }

    // 영상 — 영상: [{파일, 표지, 설명}] · 화면 안에서 바로 재생
    if (s.영상 && s.영상.length) {
      html += `<div class="shots">${s.영상.map((m) => `
        <figure class="shot clip">
          <video src="${esc(m.파일)}"${m.표지 ? ` poster="${esc(m.표지)}"` : ""} controls playsinline preload="metadata"></video>
          ${m.설명 ? `<figcaption>${esc(m.설명)}</figcaption>` : ""}
        </figure>`).join("")}</div>`;
    }

    // 교안 캡처 이미지 — 이미지: [{파일, 설명, 폰: true(휴대폰 세로 화면)}] · 누르면 원본 크기로
    if (s.이미지 && s.이미지.length) {
      html += `<div class="shots${s.이미지.length === 4 ? " two" : ""}">${s.이미지.map((m) => `
        <figure class="shot${m.폰 ? " phone" : ""}">
          <a href="${esc(m.링크 || m.파일)}" target="_blank" rel="noopener"><img src="${esc(m.파일)}" alt="${esc(m.설명 || "")}" loading="lazy"></a>
          ${m.설명 ? `<figcaption>${m.링크 ? `<a href="${esc(m.링크)}" target="_blank" rel="noopener">${esc(m.설명)} ↗</a>` : esc(m.설명)}</figcaption>` : ""}
        </figure>`).join("")}</div>`;
    }

    // 메모(※ 주의) · 바로가기 버튼 — 모든 섹션 공통
    if (s.메모) html += `<div class="note">※ ${esc(s.메모)}</div>`;
    const links = [].concat(s.원본 || [], s.링크 || []).filter((o) => o && o.주소);
    if (links.length) {
      html += `<div class="source">${links.map((o) => `
        <a class="source-btn" href="${esc(o.주소)}" target="_blank" rel="noopener">▶ ${esc(o.라벨 || "원본 보기")} ↗</a>
        ${o.설명 ? `<span class="source-note">${esc(o.설명)}</span>` : ""}`).join("")}
      </div>`;
    }

    html += `</section>`;
  });

  // 이전/다음
  const prev = list[idx - 1];
  const next = list[idx + 1];
  html += `<div class="pager">
    ${prev ? `<a href="session.html?n=${prev.번호}"><button class="btn ghost">← ${esc(label(prev))}</button></a>` : `<span class="spacer"></span>`}
    ${next ? `<a href="session.html?n=${next.번호}"><button class="btn">${esc(label(next))} →</button></a>` : `<span class="spacer"></span>`}
  </div>`;

  document.getElementById("세션본문").innerHTML = html;

  // 복사 버튼 동작
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const text = decodeURIComponent(btn.dataset.copy);
      const ok = () => {
        const old = btn.textContent;
        btn.textContent = "✓ 복사됨";
        btn.classList.add("done");
        setTimeout(() => {
          btn.textContent = old;
          btn.classList.remove("done");
        }, 1800);
      };
      const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); ok(); } catch (e) {}
        ta.remove();
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(ok, fallback);
      } else fallback();
    });
  });
}

/* ---------- 공통 ---------- */
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text || "";
}
