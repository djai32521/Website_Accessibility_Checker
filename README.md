# ♿ 웹사이트 접근성·성능 점검기 (Website Accessibility Checker)

> **Google AI Studio · Gemini API**로 만든 무료 웹 감사 도구
> HTML을 붙여넣으면 접근성·성능(정적 추정)·모범 사례·SEO 40여 개 항목을 브라우저 안에서 점검하고, Gemini가 우선순위별 수정 코드와 고친 HTML 전체를 제안합니다. 고친 버전을 바로 다시 점검해 점수 변화를 확인할 수 있습니다.

**🔗 바로 사용하기:** https://djai32521.github.io/Website_Accessibility_Checker/
**🧪 데모(API 키 불필요):** https://djai32521.github.io/Website_Accessibility_Checker/?demo

![웹사이트 접근성·성능 점검기 화면](docs/demo_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 📥 입력 3가지 | HTML 붙여넣기 · .html 파일 열기 · URL 가져오기(CORS 허용 주소만, 아래 참고) |
| 📊 4개 영역 점수 | 접근성 · 성능(정적 추정) · 모범 사례 · SEO, 0~100점 게이지 |
| 🔎 40여 개 규칙 | alt, 레이블, 버튼·링크 이름, **WCAG 명도 대비 계산**, 제목 순서, 랜드마크, 줌 차단, 렌더링 차단 스크립트, 이미지 크기·지연 로딩, DOM 크기, doctype·charset, noopener, 혼합 콘텐츠, title·description, h1, 링크 문구 등 |
| 🖍️ 요소 하이라이트 | 문제마다 해당 코드 조각을 보여 주고, ‘미리보기에서 보기’로 실제 위치를 표시 |
| ✨ Gemini 개선안 | 요약, 5분 개선 목록, 영향도 순 수정안(수정 전/후 코드), 고친 HTML 전체 |
| 🔁 다시 점검 | 고친 HTML을 적용해 점수 변화(예: 24 → 100)를 바로 확인 |
| 💾 내보내기 | 보고서 Markdown · JSON |
| 🌐 한국어 / English | 기본 한국어, 상단 버튼으로 전환 (`?lang=en`) |

## URL 가져오기에 대해 (솔직한 한계)

이 앱에는 서버가 없습니다. 브라우저는 보안 정책(**CORS**)상 다른 사이트의 HTML을 마음대로 읽을 수 없기 때문에, **상대 사이트가 CORS를 허용할 때만** URL 가져오기가 됩니다(예: `raw.githubusercontent.com`의 HTML 파일). 대부분의 사이트는 실패하므로 다음 방법을 쓰세요.

- 점검할 페이지에서 **Ctrl+U(소스 보기)** → 전체 선택·복사 → ‘HTML 붙여넣기’
- 자바스크립트로 화면을 그리는 페이지(SPA)는 개발자 도구 **Elements**에서 `<html>` 우클릭 → **Copy outerHTML**

또한 **성능 점수는 실제 로딩 시간을 재지 않고 HTML 구조로 추정한 값**입니다. 실측은 Chrome DevTools의 Lighthouse를 함께 쓰세요. 외부 CSS가 불러와지지 않으면 명도 대비 결과가 달라질 수 있습니다.

## 사용 방법

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key** → 무료 API 키를 발급합니다.
2. 앱 오른쪽 위 **API 키** 버튼을 눌러 키를 붙여넣고 저장합니다. (기본 모델: `gemini-2.5-flash`) — 규칙 점검 자체는 키 없이 동작합니다.
3. HTML을 붙여넣고 **점검 시작**을 누릅니다.
4. 문제 목록에서 항목을 펼쳐 코드와 위치를 확인합니다.
5. **AI 개선안 생성** → **고친 HTML로 다시 점검**으로 점수 변화를 확인합니다.

## 핵심 코드 — 규칙 엔진 결과를 Gemini에게 넘기기

```js
const findings = result.audits.filter((a) => !a.pass)
  .map((a) => ({ id: a.id, severity: a.sev, issue: a.title.en, count: a.count, examples: a.snippets.slice(0, 2) }));

const body = {
  contents: [{ role: "user", parts: [{ text: `You are a senior web auditor (WCAG 2.2 AA, performance, SEO)...
Scores: ${JSON.stringify(result.scores)}
Findings: ${JSON.stringify(findings)}
HTML: ${html}` }] }],
  generationConfig: {
    temperature: 0.2,
    responseMimeType: "application/json",
    responseSchema: {
      type: "OBJECT",
      properties: {
        summary: { type: "STRING" },
        quickWins: { type: "ARRAY", items: { type: "STRING" } },
        fixes: { type: "ARRAY", items: { type: "OBJECT", properties: {
          title: { type: "STRING" }, impact: { type: "STRING", enum: ["high", "medium", "low"] },
          category: { type: "STRING", enum: ["accessibility", "performance", "best-practices", "seo"] },
          why: { type: "STRING" }, before: { type: "STRING" }, after: { type: "STRING" } } } },
        fixedHtml: { type: "STRING" }
      }
    }
  }
};
await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
  body: JSON.stringify(body)
});
```

규칙 엔진이 **사실(어디가 몇 개 틀렸는지)**을 찾고, Gemini는 **우선순위와 고치는 방법**을 맡습니다. AI가 고친 HTML은 다시 같은 규칙 엔진으로 검증합니다.

## 로컬 실행

빌드 과정이 없는 순수 HTML/CSS/JS 앱입니다.

```bash
git clone https://github.com/djai32521/Website_Accessibility_Checker.git
cd Website_Accessibility_Checker
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD
audit.js     규칙 엔진 (접근성·성능·모범 사례·SEO, 명도 대비 계산, 점수)
app.js       입력(붙여넣기/파일/URL), 샌드박스 미리보기, 결과 렌더링, Gemini 개선안, 내보내기
samples.js   샘플 페이지(가상의 카페 ‘달빛 로스터리’) 문제 버전/고친 버전 + 데모용 AI 결과
i18n.js      한국어/영어 문구
styles.css   스타일 (반응형)
```

미리보기는 `sandbox="allow-same-origin"` iframe(스크립트 실행 불가)에 렌더하며, 붙여넣은 `<script>`는 `type="text/plain"`으로 바꿔 실행되지 않게 합니다.

## 시리즈: Google AI Studio로 만드는 AI 앱 17선

9번째 앱입니다. 1. AI 영수증 분석기 · 2. AI 재무 리포트 탐색기 · 3. AI 낭독 동화책 메이커 · 4. CSV와 대화하기 · 5. 마법사 체스 3D · 6. 데스크 레이서 · 7. 3D 털 시뮬레이션 · 8. AI 아케이드 게임 생성기 · **9. 웹사이트 접근성·성능 점검기** · 10. 펠리컨 캠퍼스 퀘스트 · 11~17 계속 공개 예정

## 라이선스

MIT

---

### English

**Website Accessibility & Performance Checker** — a serverless web app built with Google AI Studio (Gemini API). Paste HTML (or open a file / fetch a CORS-enabled URL) and 40+ in-browser rules score accessibility, performance (static estimate), best practices and SEO, highlighting each offending element in a sandboxed preview. Gemini then proposes prioritized before/after fixes and a fully fixed HTML that you can re-audit instantly. Most sites can't be fetched cross-origin from a browser — paste the page source instead. Korean by default, English via the top-right toggle. Your API key and HTML stay in your browser.
