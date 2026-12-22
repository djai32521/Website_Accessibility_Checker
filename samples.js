/* 샘플 페이지(가상의 카페 '달빛 로스터리') — 문제 많은 버전 / 고친 버전, 그리고 데모용 미리 생성된 AI 개선안 */
(function () {
  const svg = (bg, fg, emoji) => "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200"><rect width="320" height="200" fill="${bg}"/><circle cx="160" cy="104" r="58" fill="${fg}"/><text x="160" y="126" font-size="64" text-anchor="middle">${emoji}</text></svg>`);
  const logo = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="32" viewBox="0 0 150 32"><circle cx="16" cy="16" r="12" fill="#f5c46b"/><circle cx="21" cy="12" r="10" fill="#2b1d14"/><text x="34" y="22" font-size="14" font-family="sans-serif" font-weight="700" fill="#f3e6d3">MOONLIGHT</text></svg>`);
  const IMG = [svg("#f3e6d3", "#c98b4a", "☕"), svg("#efe2cf", "#8a5a33", "🥐"), svg("#e9dcc7", "#d9a441", "🍰")];

  const BAD = `<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>달빛</title>
<link rel="icon" href="http://moonlight-roastery.example/favicon.ico">
<script src="https://cdn.example.net/analytics.js"></script>
<script src="https://cdn.example.net/slider.min.js"></script>
<style>
@font-face { font-family: Moon; src: url(moon.woff2); }
body { margin: 0; font-family: "Malgun Gothic", sans-serif; background: #fffaf3; color: #333; }
.nav { display: flex; justify-content: space-between; align-items: center; padding: 14px 24px; background: #2b1d14; }
.nav a { color: #6b5443; margin-left: 16px; text-decoration: none; }
.hero { padding: 56px 24px; background: #f3e6d3; text-align: center; }
.hero p { color: #b9a58d; }
.btn { display: inline-block; background: #f0a945; color: #fff; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-weight: 700; }
.menu { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 24px; }
.card { background: #fff; border-radius: 12px; padding: 12px; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
.card img { width: 100%; border-radius: 8px; }
.price { color: #c9b9a6; }
.section { padding: 8px 24px 24px; }
.icon { width: 36px; height: 36px; border: 0; border-radius: 50%; background: #f0a945; }
footer { padding: 18px 24px; background: #2b1d14; }
</style>
</head>
<body>
<div class="nav">
  <img src="${logo}">
  <div><a href="#menu">메뉴</a><a href="#visit">오시는 길</a><a href="https://instagram.example.com/moonlight" target="_blank">인스타그램</a></div>
  <button class="icon" onclick="openCart()"></button>
</div>
<div class="hero">
  <h1>달빛 로스터리</h1>
  <h3>매일 아침 직접 볶는 스페셜티 커피</h3>
  <p>성수동 골목, 오전 8시부터 문을 엽니다.</p>
  <div class="btn" onclick="location.href='#menu'">지금 주문하기</div>
</div>
<div class="menu" id="menu">
  <div class="card"><img src="${IMG[0]}"><h4>달빛 라떼</h4><span class="price">5,800원</span></div>
  <div class="card"><img src="${IMG[1]}"><h4>버터 크루아상</h4><span class="price">4,200원</span></div>
  <div class="card"><img src="${IMG[2]}"><h4>바스크 치즈케이크</h4><span class="price">6,500원</span></div>
</div>
<div class="section" id="visit">
  <h2>오시는 길</h2>
  <iframe src="about:blank" width="100%" height="120" style="border:1px solid #e5d7c3;background:#f8f1e7"></iframe>
  <p>주차 안내는 <a href="/parking">여기</a>를 클릭하세요.</p>
</div>
<div class="section">
  <h2>새 원두 소식 받기</h2>
  <input type="email" placeholder="이메일 주소">
  <button>구독</button>
</div>
<footer id="menu"><center><font color="#6b5443" size="2">© 2026 달빛 로스터리 · 서울 성동구</font></center></footer>
</body>
</html>`;

  const GOOD = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>달빛 로스터리 | 성수동 스페셜티 커피 로스터리 카페</title>
<meta name="description" content="성수동 골목의 달빛 로스터리. 매일 아침 직접 볶은 스페셜티 원두로 내린 라떼와 갓 구운 크루아상, 바스크 치즈케이크를 오전 8시부터 만나 보세요.">
<link rel="canonical" href="https://moonlight-roastery.example/">
<meta property="og:title" content="달빛 로스터리 — 성수동 스페셜티 커피">
<meta property="og:image" content="https://moonlight-roastery.example/og.jpg">
<link rel="icon" href="https://moonlight-roastery.example/favicon.ico">
<script src="https://cdn.example.net/analytics.js" defer></script>
<script src="https://cdn.example.net/slider.min.js" defer></script>
<style>
@font-face { font-family: Moon; src: url(moon.woff2); font-display: swap; }
body { margin: 0; font-family: "Malgun Gothic", sans-serif; background: #fffaf3; color: #333; }
.nav { display: flex; justify-content: space-between; align-items: center; padding: 14px 24px; background: #2b1d14; }
.nav a { color: #f3e6d3; margin-left: 16px; text-decoration: none; }
.hero { padding: 56px 24px; background: #f3e6d3; text-align: center; }
.hero p { color: #5c4633; }
.btn { display: inline-block; background: #8a4b12; color: #fff; padding: 12px 24px; border-radius: 8px; font-weight: 700; text-decoration: none; }
.menu { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 24px; }
.card { background: #fff; border-radius: 12px; padding: 12px; box-shadow: 0 2px 8px rgba(0,0,0,.08); }
.card img { width: 100%; height: auto; border-radius: 8px; }
.card h3 { font-size: 17px; margin: 10px 0 4px; }
.price { color: #6b5443; }
.section { padding: 8px 24px 24px; }
.icon { width: 36px; height: 36px; border: 0; border-radius: 50%; background: #f0a945; }
footer { padding: 18px 24px; background: #2b1d14; color: #e8d9c4; font-size: 13px; text-align: center; }
</style>
</head>
<body>
<header class="nav">
  <img src="${logo}" alt="달빛 로스터리" width="150" height="32">
  <nav aria-label="주요 메뉴"><a href="#menu">메뉴</a><a href="#visit">오시는 길</a><a href="https://instagram.example.com/moonlight" target="_blank" rel="noopener">인스타그램</a></nav>
  <button class="icon" type="button" aria-label="장바구니 열기"></button>
</header>
<main>
<section class="hero">
  <h1>달빛 로스터리</h1>
  <h2>매일 아침 직접 볶는 스페셜티 커피</h2>
  <p>성수동 골목, 오전 8시부터 문을 엽니다.</p>
  <a class="btn" href="#menu">지금 주문하기</a>
</section>
<section class="menu" id="menu" aria-label="대표 메뉴">
  <article class="card"><img src="${IMG[0]}" alt="라떼 아트가 올라간 달빛 라떼" width="320" height="200"><h3>달빛 라떼</h3><span class="price">5,800원</span></article>
  <article class="card"><img src="${IMG[1]}" alt="겉이 바삭한 버터 크루아상" width="320" height="200" loading="lazy"><h3>버터 크루아상</h3><span class="price">4,200원</span></article>
  <article class="card"><img src="${IMG[2]}" alt="윗면을 진하게 구운 바스크 치즈케이크" width="320" height="200" loading="lazy"><h3>바스크 치즈케이크</h3><span class="price">6,500원</span></article>
</section>
<section class="section" id="visit">
  <h2>오시는 길</h2>
  <iframe src="about:blank" title="달빛 로스터리 위치 지도" width="100%" height="120" style="border:1px solid #e5d7c3;background:#f8f1e7"></iframe>
  <p><a href="/parking">주차 안내 보기</a></p>
</section>
<section class="section">
  <h2>새 원두 소식 받기</h2>
  <label for="email">이메일 주소</label>
  <input type="email" id="email" name="email" autocomplete="email" placeholder="you@example.com">
  <button type="submit">구독</button>
</section>
</main>
<footer><p>© 2026 달빛 로스터리 · 서울 성동구</p></footer>
</body>
</html>`;

  // 데모 모드에서 보여 줄 "미리 생성된" Gemini 개선안 (실제 API 응답 형식과 동일)
  const AI_DEMO = {
    summary: {
      ko: "작은 카페 랜딩 페이지지만 키보드·스크린 리더 사용자가 주문과 구독을 할 수 없는 치명적 문제가 있습니다. 아이콘 버튼·클릭되는 div·레이블 없는 입력 칸을 먼저 고치고, 연한 회갈색 글자의 대비를 높이면 접근성 점수가 크게 오릅니다. <head> 스크립트에 defer만 붙여도 첫 화면 표시가 빨라집니다.",
      en: "A small café landing page, but keyboard and screen-reader users can't order or subscribe. Fix the icon button, the clickable div and the unlabeled email field first, then raise the contrast of the pale brown text. Adding defer to the <head> scripts alone speeds up first paint.",
    },
    quickWins: {
      ko: ["<html lang=\"ko\">와 <meta charset=\"utf-8\"> 추가 (1분)", "head 스크립트 2개에 defer 추가 (1분)", "viewport에서 maximum-scale·user-scalable 제거 (1분)", "이미지 4개에 alt·width·height 추가 (5분)"],
      en: ["Add <html lang=\"ko\"> and <meta charset=\"utf-8\"> (1 min)", "Add defer to the two head scripts (1 min)", "Remove maximum-scale/user-scalable from viewport (1 min)", "Add alt, width and height to 4 images (5 min)"],
    },
    fixes: [
      { category: "accessibility", impact: "high", title: { ko: "주문 버튼을 진짜 링크로", en: "Make the order button a real link" }, why: { ko: "onclick이 달린 div는 Tab으로 갈 수 없고 Enter로 누를 수 없습니다. 핵심 전환 버튼이므로 가장 먼저 고칩니다.", en: "A div with onclick can't be reached with Tab or pressed with Enter — and it's the main conversion button." },
        before: `<div class="btn" onclick="location.href='#menu'">지금 주문하기</div>`, after: `<a class="btn" href="#menu">지금 주문하기</a>` },
      { category: "accessibility", impact: "high", title: { ko: "아이콘 버튼에 이름 붙이기", en: "Name the icon button" }, why: { ko: "글자 없는 원형 버튼은 스크린 리더에서 그냥 '버튼'으로만 읽힙니다.", en: "A text-less round button is announced only as \"button\"." },
        before: `<button class="icon" onclick="openCart()"></button>`, after: `<button class="icon" type="button" aria-label="장바구니 열기"></button>` },
      { category: "accessibility", impact: "high", title: { ko: "이메일 입력 칸에 레이블 연결", en: "Label the email field" }, why: { ko: "placeholder는 입력을 시작하면 사라지고 스크린 리더에서 레이블로 쓰이지 않습니다.", en: "Placeholders disappear on typing and aren't reliable labels." },
        before: `<input type="email" placeholder="이메일 주소">`, after: `<label for="email">이메일 주소</label>\n<input type="email" id="email" autocomplete="email">` },
      { category: "accessibility", impact: "medium", title: { ko: "글자 대비 4.5:1 이상으로", en: "Raise text contrast to 4.5:1" }, why: { ko: "메뉴 링크(#6b5443 on #2b1d14)는 약 2.3:1, 소개 문구(#b9a58d)는 약 1.9:1로 밝은 곳에서 거의 보이지 않습니다.", en: "Nav links are ~2.3:1 and the intro text ~1.9:1 — nearly invisible in daylight." },
        before: `.nav a { color: #6b5443; }\n.hero p { color: #b9a58d; }\n.btn { background: #f0a945; color: #fff; }`, after: `.nav a { color: #f3e6d3; }\n.hero p { color: #5c4633; }\n.btn { background: #8a4b12; color: #fff; }` },
      { category: "performance", impact: "medium", title: { ko: "스크립트 defer + 이미지 크기 지정", en: "defer scripts + size images" }, why: { ko: "head의 동기 스크립트가 HTML 파싱을 멈추고, 크기 없는 이미지는 로딩 중 레이아웃을 밀어냅니다.", en: "Sync head scripts pause parsing; unsized images shift the layout while loading." },
        before: `<script src="https://cdn.example.net/analytics.js"></script>\n<img src="latte.svg">`, after: `<script src="https://cdn.example.net/analytics.js" defer></script>\n<img src="latte.svg" alt="달빛 라떼" width="320" height="200" loading="lazy">` },
      { category: "seo", impact: "medium", title: { ko: "제목·설명을 검색 결과용으로", en: "Search-ready title and description" }, why: { ko: "'달빛' 두 글자 제목과 설명 없는 페이지는 검색 결과에서 무엇을 파는 곳인지 알 수 없습니다.", en: "A two-character title and no description tell searchers nothing." },
        before: `<title>달빛</title>`, after: `<title>달빛 로스터리 | 성수동 스페셜티 커피 로스터리 카페</title>\n<meta name="description" content="성수동 골목의 달빛 로스터리. 매일 아침 직접 볶은 원두로…">` },
      { category: "best-practices", impact: "low", title: { ko: "폐기된 태그와 보안 속성 정리", en: "Drop deprecated tags, add rel" }, why: { ko: "<center>/<font>는 HTML5에서 폐기됐고, target=_blank 링크는 rel=noopener가 필요합니다. 중복 id #menu도 정리합니다.", en: "<center>/<font> are obsolete, target=_blank needs rel=noopener, and #menu is duplicated." },
        before: `<footer id="menu"><center><font size="2">© 2026 …</font></center></footer>`, after: `<footer><p>© 2026 달빛 로스터리 · 서울 성동구</p></footer>` },
    ],
    fixedHtml: GOOD,
  };

  window.SAMPLES = { BAD, GOOD, AI_DEMO };
})();
