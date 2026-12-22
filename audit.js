/* 정적 웹 감사 엔진 — 접근성 / 성능(정적 추정) / 모범 사례 / SEO
 * 샌드박스 iframe(스크립트 실행 안 함)에 렌더한 문서를 직접 검사합니다. 실제 네트워크 로딩 시간은 측정하지 않습니다. */
(function () {
  const W = { critical: 10, serious: 7, moderate: 3, minor: 1 };
  const R = (id, cat, sev, ko, en, koD, enD) => ({ id, cat, sev, weight: W[sev], title: { ko, en }, desc: { ko: koD, en: enD } });

  const RULES = [
    // 접근성
    R("html-lang", "a11y", "serious", "<html>에 lang 속성이 없음", "<html> has no lang attribute", "스크린 리더가 어떤 언어로 읽을지 알 수 없습니다. <html lang=\"ko\">처럼 지정하세요.", "Screen readers can't tell which language to use. Add <html lang=\"en\">."),
    R("img-alt", "a11y", "critical", "이미지에 대체 텍스트(alt)가 없음", "Images without alt text", "의미 있는 이미지는 내용을 설명하는 alt를, 장식용 이미지는 alt=\"\"를 넣으세요.", "Give meaningful images a descriptive alt; use alt=\"\" for decorative ones."),
    R("input-label", "a11y", "critical", "입력 칸에 레이블이 없음", "Form fields without labels", "placeholder는 레이블을 대신하지 못합니다. <label for>나 aria-label을 연결하세요.", "Placeholders are not labels. Connect a <label for> or aria-label."),
    R("button-name", "a11y", "critical", "버튼에 접근 가능한 이름이 없음", "Buttons without an accessible name", "아이콘만 있는 버튼은 aria-label로 이름을 붙이세요.", "Icon-only buttons need an aria-label."),
    R("link-name", "a11y", "serious", "링크에 접근 가능한 이름이 없음", "Links without an accessible name", "링크 안에 텍스트나 alt가 있는 이미지, 또는 aria-label이 필요합니다.", "Links need text, an image with alt, or an aria-label."),
    R("color-contrast", "a11y", "serious", "글자와 배경의 명도 대비가 부족함", "Insufficient color contrast", "WCAG AA 기준: 일반 글자 4.5:1, 큰 글자 3:1 이상이어야 읽기 쉽습니다.", "WCAG AA: at least 4.5:1 for normal text and 3:1 for large text."),
    R("heading-order", "a11y", "moderate", "제목 단계를 건너뜀", "Heading levels skipped", "h1 다음에 바로 h3처럼 단계를 건너뛰면 문서 구조를 파악하기 어렵습니다.", "Jumping from h1 to h3 breaks the document outline."),
    R("empty-heading", "a11y", "moderate", "내용이 없는 제목 태그", "Empty headings", "빈 제목은 스크린 리더 사용자에게 혼란을 줍니다.", "Empty headings confuse screen reader users."),
    R("duplicate-id", "a11y", "moderate", "중복된 id", "Duplicate ids", "id는 문서에서 유일해야 label·aria 연결이 정확히 동작합니다.", "ids must be unique for labels and ARIA references to work."),
    R("tabindex", "a11y", "moderate", "tabindex가 0보다 큼", "tabindex greater than 0", "양수 tabindex는 자연스러운 탭 순서를 깨뜨립니다. 0 또는 -1만 쓰세요.", "Positive tabindex breaks the natural tab order. Use 0 or -1."),
    R("aria-hidden-focus", "a11y", "serious", "aria-hidden 영역 안에 포커스 가능한 요소", "Focusable elements inside aria-hidden", "보이지 않게 숨긴 영역에 키보드 포커스가 들어가면 안 됩니다.", "Keyboard focus must not land inside hidden regions."),
    R("clickable-div", "a11y", "serious", "클릭되는 div/span (키보드로 사용 불가)", "Clickable div/span (not keyboard accessible)", "onclick이 달린 div 대신 <button>이나 <a href>를 쓰세요.", "Use <button> or <a href> instead of a div with onclick."),
    R("landmark-main", "a11y", "moderate", "<main> 랜드마크가 없음", "No <main> landmark", "<header>, <nav>, <main>, <footer>로 영역을 나누면 화면 낭독기로 바로 이동할 수 있습니다.", "Use <header>, <nav>, <main>, <footer> so assistive tech can jump between regions."),
    R("viewport-zoom", "a11y", "critical", "확대(줌)를 막는 viewport 설정", "Viewport disables zoom", "user-scalable=no 또는 maximum-scale<2는 저시력 사용자의 확대를 막습니다.", "user-scalable=no or maximum-scale<2 blocks low-vision users from zooming."),
    R("frame-title", "a11y", "moderate", "iframe에 title이 없음", "iframes without title", "iframe마다 내용을 설명하는 title을 넣으세요.", "Give each iframe a descriptive title."),
    R("media-autoplay", "a11y", "moderate", "소리가 자동 재생되는 미디어", "Media autoplays with sound", "자동 재생은 muted와 함께 쓰거나 사용자가 시작하게 하세요.", "Autoplay only when muted, or let the user start playback."),
    // 성능(정적 추정)
    R("render-blocking", "perf", "critical", "렌더링을 막는 <head> 스크립트", "Render-blocking scripts in <head>", "<head>의 외부 스크립트는 defer 또는 async를 붙여 화면 표시를 늦추지 않게 하세요.", "Add defer or async to external scripts in <head>."),
    R("img-dimensions", "perf", "serious", "이미지에 width/height가 없음 (레이아웃 흔들림)", "Images without width/height (layout shift)", "크기를 지정하면 이미지 로딩 중 화면이 밀리는 현상(CLS)을 막을 수 있습니다.", "Explicit sizes prevent layout shift (CLS) while images load."),
    R("img-lazy", "perf", "moderate", "아래쪽 이미지에 지연 로딩이 없음", "Below-the-fold images not lazy-loaded", "첫 화면 밖 이미지는 loading=\"lazy\"로 나중에 불러오세요.", "Use loading=\"lazy\" for images outside the first screen."),
    R("img-format", "perf", "minor", "구형 이미지 포맷(JPG·PNG·GIF)", "Legacy image formats (JPG/PNG/GIF)", "WebP·AVIF로 바꾸면 용량을 25~50% 줄일 수 있습니다.", "WebP/AVIF are typically 25–50% smaller."),
    R("html-size", "perf", "moderate", "HTML 문서가 큼 (100KB 초과)", "Large HTML document (>100 KB)", "인라인 데이터와 불필요한 마크업을 줄이세요.", "Trim inline data and unnecessary markup."),
    R("dom-size", "perf", "serious", "DOM 요소가 너무 많음 (800개 초과)", "Excessive DOM size (>800 elements)", "요소가 많을수록 스타일 계산과 메모리 사용이 늘어납니다.", "More elements mean slower style calculation and more memory."),
    R("dom-depth", "perf", "minor", "DOM 깊이가 깊음 (32단계 초과)", "Deep DOM (>32 levels)", "중첩을 줄이면 레이아웃 계산이 빨라집니다.", "Flatter trees lay out faster."),
    R("inline-data", "perf", "minor", "큰 data: URI 인라인 리소스", "Large inline data: URIs", "10KB 넘는 data URI는 별도 파일로 두면 캐시를 활용할 수 있습니다.", "data URIs over 10 KB can't be cached separately."),
    R("font-display", "perf", "moderate", "@font-face에 font-display가 없음", "@font-face without font-display", "font-display: swap을 쓰면 글꼴을 받는 동안에도 글자가 보입니다.", "font-display: swap keeps text visible while fonts load."),
    R("third-party", "perf", "moderate", "외부 도메인이 많음 (5개 초과)", "Many third-party origins (>5)", "도메인마다 DNS·연결 시간이 추가됩니다. 꼭 필요한 것만 남기세요.", "Each origin adds DNS and connection time."),
    R("doc-write", "perf", "serious", "document.write 사용", "Uses document.write", "document.write는 파싱을 멈추게 합니다.", "document.write blocks the parser."),
    // 모범 사례
    R("doctype", "bp", "serious", "<!DOCTYPE html>이 없음", "Missing <!DOCTYPE html>", "doctype이 없으면 브라우저가 호환(쿼크) 모드로 렌더링합니다.", "Without a doctype the browser renders in quirks mode."),
    R("charset", "bp", "serious", "문자 인코딩(charset) 선언이 없음", "No charset declaration", "<meta charset=\"utf-8\">을 <head> 맨 앞에 넣어 한글 깨짐을 막으세요.", "Put <meta charset=\"utf-8\"> first in <head>."),
    R("noopener", "bp", "moderate", "target=\"_blank\" 링크에 rel=\"noopener\"가 없음", "target=\"_blank\" without rel=\"noopener\"", "새 창이 원래 페이지를 조작하지 못하도록 rel=\"noopener\"를 붙이세요.", "Add rel=\"noopener\" so the new tab can't control your page."),
    R("mixed-content", "bp", "serious", "http:// 리소스 (혼합 콘텐츠)", "http:// resources (mixed content)", "HTTPS 페이지에서 http 리소스는 차단되거나 경고가 뜹니다.", "http resources are blocked or flagged on HTTPS pages."),
    R("deprecated", "bp", "serious", "폐기된 HTML 태그", "Deprecated HTML tags", "<font>, <center>, <marquee> 등은 CSS로 대체하세요.", "Replace <font>, <center>, <marquee> etc. with CSS."),
    R("inline-handler", "bp", "minor", "인라인 이벤트 핸들러(onclick 등)", "Inline event handlers (onclick…)", "addEventListener를 쓰면 CSP(콘텐츠 보안 정책)를 적용하기 쉽습니다.", "addEventListener works with a strict Content Security Policy."),
    R("img-empty-src", "bp", "moderate", "src가 비어 있는 이미지", "Images with empty src", "빈 src는 불필요한 요청을 일으킵니다.", "An empty src triggers a useless request."),
    // SEO
    R("title", "seo", "critical", "<title>이 없거나 너무 짧음/김", "Missing or poorly sized <title>", "검색 결과 제목입니다. 10~60자로 페이지를 설명하세요.", "This is the search result headline. Use 10–60 characters."),
    R("meta-desc", "seo", "serious", "meta description이 없거나 부적절함", "Missing or poor meta description", "검색 결과 요약문입니다. 50~160자로 작성하세요.", "This is the search snippet. Use 50–160 characters."),
    R("viewport", "seo", "serious", "모바일 viewport 설정이 없음", "No mobile viewport", "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">을 넣으세요.", "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">."),
    R("h1", "seo", "moderate", "h1이 없거나 여러 개", "Missing or multiple h1", "페이지 주제를 나타내는 h1을 하나만 두세요.", "Use exactly one h1 that states the page topic."),
    R("link-text", "seo", "moderate", "의미 없는 링크 문구 (여기, 더보기…)", "Non-descriptive link text (click here…)", "링크만 읽어도 목적지를 알 수 있게 쓰세요.", "Link text should describe the destination."),
    R("robots", "seo", "critical", "검색 노출 차단(noindex)", "Blocked from indexing (noindex)", "의도한 것이 아니라면 robots noindex를 제거하세요.", "Remove robots noindex unless intentional."),
    R("canonical", "seo", "minor", "canonical 링크가 없음", "No canonical link", "중복 URL이 있을 때 대표 주소를 알려 줍니다.", "Tells search engines the preferred URL."),
    R("og", "seo", "minor", "Open Graph(og:title/og:image)가 없음", "No Open Graph tags", "SNS 공유 미리보기 카드에 쓰입니다.", "Used for social sharing previews."),
  ];

  /* ---------- 유틸 ---------- */
  const FOCUSABLE = "a[href],button,input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex='-1']),iframe,[contenteditable=true]";
  const txt = (el) => (el.textContent || "").replace(/\s+/g, " ").trim();
  function accName(el, doc) {
    const al = el.getAttribute("aria-label"); if (al && al.trim()) return al.trim();
    const lb = el.getAttribute("aria-labelledby");
    if (lb) { const s = lb.split(/\s+/).map((id) => doc.getElementById(id)).filter(Boolean).map(txt).join(" ").trim(); if (s) return s; }
    const t = txt(el); if (t) return t;
    const img = el.querySelector("img[alt]"); if (img && img.getAttribute("alt").trim()) return img.getAttribute("alt").trim();
    const svgT = el.querySelector("svg title"); if (svgT && txt(svgT)) return txt(svgT);
    if (el.getAttribute("title")) return el.getAttribute("title").trim();
    if (el.tagName === "INPUT" && ["submit", "button", "reset"].includes(el.type) && el.value) return el.value;
    return "";
  }
  const snippet = (el) => { const h = el.outerHTML.replace(/\s+/g, " "); const open = h.match(/^<[^>]*>/)?.[0] || h; return open.length > 160 ? open.slice(0, 157) + "…" : open; };

  function parseRGB(s) {
    const m = String(s).match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
  }
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const blend = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  function bgOf(el, win) {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = win.getComputedStyle(n);
      if (cs.backgroundImage && cs.backgroundImage !== "none") return null; // 배경 이미지·그라데이션은 판정 불가
      const c = parseRGB(cs.backgroundColor);
      if (c && c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
    }
    let out = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) out = blend(layers[i], out);
    return out;
  }

  /* ---------- 감사 실행 ---------- */
  function run(doc, html) {
    const win = doc.defaultView, F = {}; // id → { nodes, snippets, extra }
    const fail = (id, el, extra) => { const f = (F[id] = F[id] || { nodes: [], snippets: [], extra: [] }); if (el) { f.nodes.push(el); if (f.snippets.length < 4) f.snippets.push(snippet(el)); } if (extra) f.extra.push(extra); };
    const $$ = (s) => [...doc.querySelectorAll(s)];
    const head = doc.head, rawLower = html.toLowerCase();

    // 접근성
    if (!(doc.documentElement.getAttribute("lang") || "").trim()) fail("html-lang", doc.documentElement);
    $$("img").forEach((img) => { if (!img.hasAttribute("alt")) fail("img-alt", img); });
    $$("input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea").forEach((el) => {
      if (el.closest("[hidden]") || !el.getClientRects().length) return;
      const id = el.id, byFor = id && doc.querySelector(`label[for="${CSS.escape(id)}"]`);
      if (!byFor && !el.closest("label") && !(el.getAttribute("aria-label") || "").trim() && !el.getAttribute("aria-labelledby") && !el.getAttribute("title")) fail("input-label", el);
    });
    $$("button,[role=button],input[type=image]").forEach((el) => { if (el.getClientRects().length && !accName(el, doc) && !(el.tagName === "INPUT" && el.alt)) fail("button-name", el); });
    $$("a[href]").forEach((el) => { if (el.getClientRects().length && !accName(el, doc)) fail("link-name", el); });
    const hs = $$("h1,h2,h3,h4,h5,h6");
    let prev = 0;
    hs.forEach((h) => { const lv = +h.tagName[1]; if (prev && lv > prev + 1) fail("heading-order", h, `h${prev} → h${lv}`); prev = lv; if (!txt(h) && !h.querySelector("img[alt]")) fail("empty-heading", h); });
    const ids = {}; $$("[id]").forEach((el) => { (ids[el.id] = ids[el.id] || []).push(el); });
    Object.entries(ids).forEach(([id, els]) => { if (els.length > 1) fail("duplicate-id", els[1], `#${id} ×${els.length}`); });
    $$("[tabindex]").forEach((el) => { if (+el.getAttribute("tabindex") > 0) fail("tabindex", el); });
    $$("[aria-hidden=true]").forEach((el) => { if (el.matches(FOCUSABLE) || el.querySelector(FOCUSABLE)) fail("aria-hidden-focus", el); });
    $$("div[onclick],span[onclick],li[onclick],img[onclick],div[data-wc-onclick],span[data-wc-onclick],li[data-wc-onclick],img[data-wc-onclick]").forEach((el) => { if (!el.getAttribute("role") && !el.hasAttribute("tabindex")) fail("clickable-div", el); });
    if (!doc.querySelector("main,[role=main]")) fail("landmark-main", doc.body);
    const vp = head?.querySelector("meta[name=viewport]");
    if (vp) { const c = (vp.getAttribute("content") || "").toLowerCase().replace(/\s/g, ""); const ms = c.match(/maximum-scale=([\d.]+)/); if (/user-scalable=(no|0)/.test(c) || (ms && +ms[1] < 2)) fail("viewport-zoom", vp); }
    $$("iframe").forEach((el) => { if (!(el.getAttribute("title") || "").trim()) fail("frame-title", el); });
    $$("video[autoplay],audio[autoplay]").forEach((el) => { if (!el.hasAttribute("muted")) fail("media-autoplay", el); });
    // 명도 대비 (텍스트가 직접 있는 보이는 요소)
    let checked = 0;
    for (const el of $$("body *")) {
      if (checked > 600) break;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "TITLE", "OPTION"].includes(el.tagName)) continue;
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own || !el.getClientRects().length) continue;
      const cs = win.getComputedStyle(el);
      if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
      checked++;
      const fg = parseRGB(cs.color), bg = bgOf(el, win);
      if (!fg || !bg) continue;
      const c = ratio(fg[3] < 1 ? blend(fg, bg) : fg, bg);
      const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700 || cs.fontWeight === "bold";
      const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
      if (c < need) fail("color-contrast", el, `${c.toFixed(2)}:1 < ${need}:1 — "${txt(el).slice(0, 30)}"`);
    }

    // 성능
    head && [...head.querySelectorAll("script[src]")].forEach((s) => { const ty = (s.getAttribute("data-wc-type") || "").toLowerCase(); if (!s.hasAttribute("async") && !s.hasAttribute("defer") && ty !== "module") fail("render-blocking", s); });
    const imgs = $$("img");
    imgs.forEach((img, i) => {
      if (!img.getAttribute("width") || !img.getAttribute("height")) fail("img-dimensions", img);
      if (i >= 2 && img.getAttribute("loading") !== "lazy") fail("img-lazy", img);
      const src = img.getAttribute("src") || "";
      if (/\.(jpe?g|png|gif)(\?|#|$)/i.test(src)) fail("img-format", img);
      if (img.hasAttribute("src") && !src.trim()) fail("img-empty-src", img);
    });
    const bytes = new TextEncoder().encode(html).length;
    if (bytes > 100 * 1024) fail("html-size", null, `${(bytes / 1024).toFixed(0)} KB`);
    const all = doc.getElementsByTagName("*");
    if (all.length > 800) fail("dom-size", null, `${all.length}`);
    let depth = 0; const walk = (n, d) => { if (d > depth) depth = d; for (const c of n.children) walk(c, d + 1); }; walk(doc.documentElement, 1);
    if (depth > 32) fail("dom-depth", null, `${depth}`);
    const dataUris = html.match(/data:[^"')\s]{10240,}/g) || [];
    if (dataUris.length) fail("inline-data", null, `${dataUris.length} × >10KB`);
    const css = $$("style").map((s) => s.textContent).join("\n");
    (css.match(/@font-face\s*{[^}]*}/gi) || []).forEach((ff) => { if (!/font-display/i.test(ff)) fail("font-display", null, ff.replace(/\s+/g, " ").slice(0, 90)); });
    const origins = new Set();
    $$("script[src],link[href],img[src],iframe[src],source[src],video[src],audio[src]").forEach((el) => {
      const u = el.getAttribute("src") || el.getAttribute("href") || ""; const m = u.match(/^(?:https?:)?\/\/([^/?#]+)/i); if (m) origins.add(m[1].toLowerCase());
    });
    if (origins.size > 5) fail("third-party", null, [...origins].join(", "));
    if (/document\.write\s*\(/.test(rawLower)) fail("doc-write", null, "document.write(…)");

    // 모범 사례
    if (!/^\s*(<!--[\s\S]*?-->\s*)*<!doctype html/i.test(html)) fail("doctype", null, "<!DOCTYPE html>");
    if (!head?.querySelector("meta[charset]") && !head?.querySelector("meta[http-equiv=Content-Type i]")) fail("charset", null, "<meta charset=\"utf-8\">");
    $$("a[target=_blank]").forEach((a) => { const rel = (a.getAttribute("rel") || "").toLowerCase(); if (!/noopener|noreferrer/.test(rel)) fail("noopener", a); });
    $$("script[src],link[href],img[src],iframe[src],source[src],video[src],audio[src],form[action]").forEach((el) => {
      const u = el.getAttribute("src") || el.getAttribute("href") || el.getAttribute("action") || ""; if (/^http:\/\//i.test(u)) fail("mixed-content", el);
    });
    $$("font,center,marquee,blink,big,strike,tt,frameset").forEach((el) => fail("deprecated", el));
    $$("*").forEach((el) => { for (const a of el.attributes) if (/^(data-wc-)?on[a-z]+$/.test(a.name)) { fail("inline-handler", el); break; } });

    // SEO
    const title = (doc.title || "").trim();
    if (title.length < 10 || title.length > 60) fail("title", head?.querySelector("title") || null, title ? `"${title}" (${title.length})` : "—");
    const md = head?.querySelector("meta[name=description]"), mdc = (md?.getAttribute("content") || "").trim();
    if (mdc.length < 50 || mdc.length > 160) fail("meta-desc", md || null, mdc ? `${mdc.length}` : "—");
    if (!vp) fail("viewport", null, "<meta name=\"viewport\">");
    const h1s = $$("h1"); if (h1s.length !== 1) fail("h1", h1s[1] || null, `h1 ×${h1s.length}`);
    const GENERIC = /^(여기|여기를 클릭|클릭|더보기|더 보기|자세히|자세히 보기|바로가기|링크|click here|here|more|read more|learn more|link|this)$/i;
    $$("a[href]").forEach((a) => { if (GENERIC.test(accName(a, doc))) fail("link-text", a); });
    const rob = head?.querySelector("meta[name=robots]"); if (rob && /noindex/i.test(rob.getAttribute("content") || "")) fail("robots", rob);
    if (!head?.querySelector("link[rel=canonical]")) fail("canonical", null, "<link rel=\"canonical\">");
    if (!head?.querySelector("meta[property='og:title']") || !head?.querySelector("meta[property='og:image']")) fail("og", null, "og:title / og:image");

    // 점수
    const audits = RULES.map((r) => ({ ...r, pass: !F[r.id], count: F[r.id] ? Math.max(F[r.id].nodes.length, F[r.id].extra.length, 1) : 0, nodes: F[r.id]?.nodes || [], snippets: F[r.id]?.snippets || [], extra: F[r.id]?.extra || [] }));
    const scores = {};
    for (const cat of ["perf", "a11y", "bp", "seo"]) {
      const list = audits.filter((a) => a.cat === cat), tot = list.reduce((s, a) => s + a.weight, 0);
      scores[cat] = Math.round((100 * list.filter((a) => a.pass).reduce((s, a) => s + a.weight, 0)) / tot);
    }
    const stats = { bytes, elements: all.length, depth, images: imgs.length, scripts: $$("script").length, styles: $$("link[rel=stylesheet],style").length, origins: origins.size, contrastChecked: checked };
    return { scores, audits, stats };
  }

  window.WebAudit = { RULES, run };
})();
