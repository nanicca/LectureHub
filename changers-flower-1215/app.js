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


// 그림 한 장(이미지·GIF·영상) — "파일명" 또는 { 파일, 캡션 }
const fig = (m) => {
  const f = typeof m === "string" ? m : m.파일;
  const cap = typeof m === "string" ? "" : (m.캡션 || "");
  const body = /\.mp4$/i.test(f)
    ? `<video src="${esc(f)}" controls playsinline preload="metadata"></video>`
    : `<a href="${esc(f)}" target="_blank" rel="noopener" title="크게 보기"><img src="${esc(f)}" loading="lazy" alt="${esc(cap)}"></a>`;
  return `<figure class="fig">${body}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
};

/* ---------- 메인 페이지 렌더 ---------- */
function renderIndex() {
  const d = 강의정보;

  // 회차 탭 (?r=2 처럼 주소로도 열림, 없으면 마지막 회차)
  const rq = parseInt(new URLSearchParams(location.search).get("r"), 10);
  const r = d.회차목록.find((x) => x.회차 === rq) || d.회차목록[d.회차목록.length - 1];
  if (d.회차목록.length < 2) document.getElementById("회차탭").style.display = "none";
  document.getElementById("회차탭").innerHTML = d.회차목록
    .map((x) => `<a href="index.html?r=${x.회차}" class="${x === r ? "active" : ""}"${x === r ? ' aria-current="page"' : ""}>${x.회차}회차 <small>${esc(x.강의일자)}</small></a>`)
    .join("");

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
    const KIND = {큐알: "강의 사이트 QR", 패들렛: "결과 올리기", 도구: "도구 바로가기", 전후: "포장 전·후 사진 (실습 1)", 샘플: "샘플 이미지 5장", 레퍼런스: "레퍼런스 이미지 6장"};
    const kinds = [...new Set(files.map((f) => f.종류 || "도구"))];
    let prevKind = null;
    filesEl.innerHTML = files
      .map(
        (f) => (kinds.length > 1 && (f.종류 || "도구") !== prevKind && (prevKind = f.종류 || "도구") ? `<div class="file-group kind-${esc(prevKind)}"><i></i>${esc(KIND[prevKind] || prevKind)}</div>` : "") + `
        <div class="file kind-${esc(f.종류 || "도구")}">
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

  // 상단 네비 (전체 차시)
  const nav = list
    .map(
      (x) =>
        `<a href="session.html?n=${x.번호}" class="${x.번호 === n ? "active" : ""}">${esc(label(x))}</a>`
    )
    .join("");
  document.getElementById("상단네비").innerHTML =
    `<a class="home" href="index.html?r=${c.회차}">← ${d.회차목록.length < 2 ? "" : c.회차 + "회차 "}목록</a>` + nav;

  // 히어로
  document.getElementById("세션히어로").innerHTML = `
    <div class="wrap">
      <div class="eyebrow">${d.회차목록.length < 2 ? "" : c.회차 + "회차 "}${esc(label(c))} · ${esc(r.강의명)}</div>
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
  const isInfo = (s) => s && (s.type === "표" || s.type === "체크리스트");
  const secs = c.섹션 || [];
  const half = secs.map(() => false);
  for (let i = 0; i < secs.length - 1; i++) {
    if (isInfo(secs[i]) && isInfo(secs[i + 1])) { half[i] = half[i + 1] = true; i++; }
  }
  secs.forEach((s, i) => {
    html += `<section class="block${half[i] ? " half" : ""}" id="sec-${i}"><h2>${esc(s.제목)}</h2>`;

    if (s.type === "문단") {
      html += `<p>${esc(s.내용)}</p>`;
    } else if (s.type === "표") {
      html += `<table><thead><tr>${s.헤더
        .map((h) => `<th>${esc(h)}</th>`)
        .join("")}</tr></thead><tbody>${s.행
        .map((r) => `<tr>${r.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`;
      if (s.팁) html += `<p class="tip">${esc(s.팁)}</p>`;
    } else if (s.type === "실습") {
      const pics = s.그림 || [];
      if (pics.length) html += `<div class="pr-row"><div class="pr-main">`;
      if (s.설명) html += `<p class="note">${esc(s.설명)}</p>`;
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
      if (s.단계 && s.단계.length) html += `<ol class="steps">${s.단계.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>`;
      if (s.팁) html += `<p class="tip">${esc(s.팁)}</p>`;
      if (pics.length) html += `</div><div class="pr-side">${pics.map(fig).join("")}</div></div>`;
      if (s.원본 && s.원본.주소) {
        html += `<div class="source">
          <a class="source-btn" href="${esc(s.원본.주소)}" target="_blank" rel="noopener">▶ ${esc(s.원본.라벨 || "원본 보기")} ↗</a>
          ${s.원본.설명 ? `<span class="source-note">${esc(s.원본.설명)}</span>` : ""}
        </div>`;
      }
    } else if (s.type === "이미지") {
      if (s.설명) html += `<p class="note">${esc(s.설명)}</p>`;
      const n = s.항목.length;
      const cols = s.칸 || Math.min(n, 3);
      html += `<div class="figs cols-${cols}">${s.항목.map(fig).join("")}</div>`;
      if (s.팁) html += `<p class="tip">${esc(s.팁)}</p>`;
    } else if (s.type === "다운로드") {
      // 실습용 사진 내려받기 — 썸네일 + 다운로드 버튼 (종류별 색)
      if (s.설명) html += `<p class="note">${esc(s.설명)}</p>`;
      html += `<div class="files dl-files">${s.항목.map((f) => `
        <div class="file kind-${esc(s.종류 || "샘플")}">
          <a href="${esc(f.파일)}" target="_blank" rel="noopener"><img src="${esc(f.파일)}" loading="lazy" alt="" class="dl-thumb"></a>
          <div><div class="name">${esc(f.이름)}</div><div class="desc">${esc(f.설명 || "")}</div></div>
          <a class="btn" href="${esc(f.파일)}" download="${esc(f.다운로드 || f.파일)}">다운로드</a>
        </div>`).join("")}</div>`;
    } else if (s.type === "카드") {
      if (s.설명) html += `<p class="note">${esc(s.설명)}</p>`;
      const cols = s.칸 || Math.min(s.항목.length, 4);
      html += `<div class="infocards cols-${cols}">${s.항목.map((c, i) => `<div class="infocard">
          <div class="ic-head">${s.번호 === false ? "" : `<span class="ic-num">${i + 1}</span>`}<strong>${esc(c.제목)}</strong></div>
          <p>${esc(c.내용 || "")}</p>${c.꼬리 ? `<span class="ic-tail">${esc(c.꼬리)}</span>` : ""}</div>`).join("")}</div>`;
      if (s.팁) html += `<p class="tip">${esc(s.팁)}</p>`;
    } else if (s.type === "슬라이드") {
      // 교안 슬라이드 이미지 + (있으면) 오른쪽에 복사 프롬프트, 아래에 GIF·영상
      const ps = s.프롬프트 || [];
      const media = (s.미디어 || []).map((m) => /\.mp4$/i.test(m)
        ? `<video src="${esc(m)}" controls playsinline preload="metadata"></video>`
        : `<a href="${esc(m)}" target="_blank" rel="noopener"><img src="${esc(m)}" loading="lazy" alt=""></a>`).join("");
      const side = ps.length || s.설명;
      html += `<div class="slide-row${side ? " with-side" : ""}"><div class="slide-main">`;
      if (s.이미지) html += `<a class="slide-img" href="${esc(s.이미지)}" target="_blank" rel="noopener" title="크게 보기"><img src="${esc(s.이미지)}" loading="lazy" alt="${esc(s.제목)}"></a>`;
      if (media) html += `<div class="slide-media">${media}</div>`;
      html += `</div>`;
      if (side) {
        html += `<div class="slide-side">`;
        if (s.설명) html += `<p class="slide-note">${esc(s.설명)}</p>`;
        ps.forEach((p) => {
          html += `<div class="prompt">
            <span class="label">${esc(p.라벨 || "프롬프트")}</span>
            <pre>${mark(p.내용)}</pre>
            <button class="copy-btn" data-copy="${encodeURIComponent(p.내용)}">📋 복사</button>
          </div>`;
        });
        html += `</div>`;
      }
      html += `</div>`;
    } else if (s.type === "체크리스트") {
      html += `<ul class="checklist">${s.항목
        .map((it) => `<li>${esc(it)}</li>`)
        .join("")}</ul>`;
      if (s.팁) html += `<p class="tip">${esc(s.팁)}</p>`;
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
