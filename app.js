/* 웹사이트 접근성·성능 점검기 — 브라우저 내 규칙 엔진(audit.js) + Google Gemini API 개선안
 * 서버 없이 브라우저에서 Gemini REST API를 직접 호출합니다. */
const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const CATS = ["perf", "a11y", "bp", "seo"];
const SEV = { critical: 4, serious: 3, moderate: 2, minor: 1 };
const qs = new URLSearchParams(location.search);

const state = {
  lang: qs.get("lang") || localStorage.getItem("wac.lang") || "ko",
  key: localStorage.getItem("wac.key") || "",
  model: localStorage.getItem("wac.model") || "gemini-2.5-flash",
  base: "", result: null, before: null, ai: null, aiDemo: false, filter: "all", dev: "desktop", hl: null,
};
const t = (k) => I18N[state.lang][k] ?? k;
const tx = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[state.lang] ?? v.ko : v);
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2800); }
const status = (msg, cls = "") => { $("#status").className = "status " + cls; $("#status").textContent = msg || ""; };

/* ---------- Gemini 호출 ---------- */
const AI_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING", description: "2-3 sentence overall assessment" },
    quickWins: { type: "ARRAY", items: { type: "STRING" }, description: "3-5 fixes that take under 5 minutes" },
    fixes: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          category: { type: "STRING", enum: ["accessibility", "performance", "best-practices", "seo"] },
          impact: { type: "STRING", enum: ["high", "medium", "low"] },
          why: { type: "STRING" }, before: { type: "STRING" }, after: { type: "STRING" },
        },
        required: ["title", "category", "impact", "why", "before", "after"],
      },
    },
    fixedHtml: { type: "STRING", description: "complete corrected HTML document, or empty string if too long" },
  },
  required: ["summary", "quickWins", "fixes", "fixedHtml"],
};

async function gemini(parts, schema) {
  const body = { contents: [{ role: "user", parts }], generationConfig: { temperature: 0.2 } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": state.key },
    body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(text) : text;
}

async function aiFix() {
  const R = state.result;
  if (!R) return toast(t("needRun"));
  const html = $("#html").value;
  if (!state.key) {
    if (html.trim() === SAMPLES.BAD.trim()) { state.ai = SAMPLES.AI_DEMO; state.aiDemo = true; renderAI(); return; }
    toast(t("needKey")); openKey(); return;
  }
  const out = $("#aiOut"); out.className = "muted busy"; out.textContent = t("aiThinking"); $("#aiBtn").disabled = true;
  try {
    const findings = R.audits.filter((a) => !a.pass).map((a) => ({ id: a.id, category: a.cat, severity: a.sev, issue: a.title.en, count: a.count, examples: a.snippets.slice(0, 2), details: a.extra.slice(0, 3) }));
    const small = html.length <= 25000;
    const prompt = `You are a senior web auditor (WCAG 2.2 AA accessibility, web performance, HTML best practices, SEO).
An automated in-browser audit produced the scores and findings below. Review the HTML and write recommendations in ${t("lang")} (keep code in English/original).
- summary: 2-3 sentences on the biggest user impact.
- quickWins: 3-5 fixes that take under 5 minutes.
- fixes: 5-8 items ordered by user impact. "before" must be a short snippet from the page (max 10 lines), "after" the corrected snippet. Explain "why" concretely (who is affected, numbers like contrast ratios when relevant).
- fixedHtml: ${small ? "the COMPLETE corrected HTML document. Keep the same content, layout and visual design; fix every finding you can (lang, charset, labels, alt, contrast colors, landmarks, defer, image sizes, meta tags…)." : 'return "" (the page is too long).'}
Scores (0-100): ${JSON.stringify(R.scores)}
Stats: ${JSON.stringify(R.stats)}
Findings: ${JSON.stringify(findings)}
HTML${html.length > 40000 ? " (truncated)" : ""}:
${html.slice(0, 40000)}`;
    const r = await gemini([{ text: prompt }], AI_SCHEMA);
    state.ai = { summary: String(r.summary || ""), quickWins: (r.quickWins || []).map(String), fixes: (r.fixes || []).slice(0, 10), fixedHtml: /<html|<body|<!doctype/i.test(r.fixedHtml || "") ? r.fixedHtml : "" };
    state.aiDemo = false; renderAI();
  } catch (e) { out.className = "err"; out.textContent = `${t("fail")}: ${e.message}`; }
  finally { $("#aiBtn").disabled = false; }
}

/* ---------- 미리보기 & 감사 ---------- */
function withBase(html, base) {
  if (!base || /<base\s/i.test(html)) return html;
  const tag = `<base href="${esc(base)}">`;
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + tag) : tag + html;
}
// 미리보기에서는 스크립트를 실행하지 않도록 type을 바꿔 둡니다(원래 type은 data-wc-type에 보존).
const neuter = (html) => html
  .replace(/<script\b[^>]*>/gi, (tag) => tag.replace(/\stype\s*=/i, " data-wc-type=").replace(/^<script/i, '<script type="text/plain"'))
  .replace(/<[a-z][a-z0-9-]*\s[^>]*>/gi, (tag) => tag.replace(/\s(on[a-z]+)\s*=/gi, " data-wc-$1="));
function loadPreview(html) {
  return new Promise((ok) => {
    const pv = $("#pv"); let done = false;
    const fin = () => { if (done) return; done = true; requestAnimationFrame(() => requestAnimationFrame(ok)); };
    pv.onload = fin; setTimeout(fin, 3500);
    pv.srcdoc = withBase(neuter(html), state.base);
  });
}

async function runAudit(opts = {}) {
  const html = $("#html").value;
  if (!html.trim()) return toast(t("needHtml"));
  localStorage.setItem("wac.html", html.slice(0, 400000));
  if (!opts.keepAi) { state.ai = null; state.before = null; }
  $("#runBtn").disabled = true;
  await loadPreview(html);
  const doc = $("#pv").contentDocument;
  const st = doc.createElement("style"); st.textContent = ".__wc_hl{outline:3px solid #e11d48!important;outline-offset:2px!important;box-shadow:0 0 0 7px rgba(225,29,72,.25)!important}";
  (doc.head || doc.documentElement).append(st);
  state.result = WebAudit.run(doc, html); state.hl = null;
  $("#runBtn").disabled = false;
  renderResults(); renderAI();
  if (!opts.quiet) $("#results").scrollIntoView({ behavior: "smooth", block: "start" });
}

function highlight(id, i) {
  const a = state.result.audits.find((x) => x.id === id); const node = a?.nodes[i % a.nodes.length];
  if (!node) return;
  $("#pv").contentDocument.querySelectorAll(".__wc_hl").forEach((n) => n.classList.remove("__wc_hl"));
  node.classList.add("__wc_hl"); node.scrollIntoView({ block: "center" });
  $("#pvwrap").scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ---------- 렌더링 ---------- */
const color = (s) => (s >= 90 ? "#0a8a3a" : s >= 50 ? "#c2410c" : "#d61f2c");
function gauge(cat, s, prev) {
  const C = 2 * Math.PI * 44, len = (s / 100) * C;
  const delta = prev != null && prev !== s ? `<span class="delta ${s > prev ? "up" : "down"}">${prev} → ${s}</span>` : "";
  return `<div class="gauge"><svg viewBox="0 0 100 100" role="img" aria-label="${t("cat_" + cat)} ${s}"><circle cx="50" cy="50" r="44" class="track"/>
    <circle cx="50" cy="50" r="44" fill="none" stroke="${color(s)}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${len} ${C}" transform="rotate(-90 50 50)"/>
    <text x="50" y="58" text-anchor="middle" fill="${color(s)}">${s}</text></svg><b>${t("cat_" + cat)}</b>${delta}</div>`;
}
function renderResults() {
  const R = state.result;
  if (!R) { $("#gauges").innerHTML = CATS.map((c) => `<div class="gauge empty"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="track"/><text x="50" y="58" text-anchor="middle">–</text></svg><b>${t("cat_" + c)}</b></div>`).join(""); $("#stats").innerHTML = ""; $("#issues").innerHTML = ""; $("#passed").innerHTML = ""; $("#catFilter").innerHTML = ""; return; }
  $("#gauges").innerHTML = CATS.map((c) => gauge(c, R.scores[c], state.before?.[c])).join("");
  const S = R.stats;
  $("#stats").innerHTML = [["st_bytes", (S.bytes / 1024).toFixed(1) + " KB"], ["st_elements", S.elements], ["st_depth", S.depth], ["st_images", S.images], ["st_scripts", S.scripts], ["st_origins", S.origins]]
    .map(([k, v]) => `<div><span>${t(k)}</span><b>${v}</b></div>`).join("");
  const fails = R.audits.filter((a) => !a.pass);
  const n = (c) => fails.filter((a) => c === "all" || a.cat === c).length;
  $("#catFilter").innerHTML = ["all", ...CATS].map((c) => `<button type="button" data-cat="${c}" class="${state.filter === c ? "on" : ""}">${c === "all" ? t("all") : t("cat_" + c).replace(/ \(.*\)/, "")} <i>${n(c)}</i></button>`).join("");
  const list = fails.filter((a) => state.filter === "all" || a.cat === state.filter).sort((a, b) => SEV[b.sev] - SEV[a.sev] || b.weight - a.weight);
  $("#issues").innerHTML = list.length ? list.map((a) => `<details class="issue ${a.sev}"><summary><span class="sev">${t("sev_" + a.sev)}</span><span class="tt">${esc(tx(a.title))}</span><span class="cnt">${a.count}${t("count")}</span><span class="tag">${t("cat_" + a.cat).replace(/ \(.*\)/, "")}</span></summary>
      <p>${esc(tx(a.desc))}</p>
      ${a.extra.length ? `<ul class="extra">${a.extra.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${a.snippets.map((s, i) => `<div class="snip"><code>${esc(s)}</code>${a.nodes[i] ? `<button type="button" class="ghost sm" data-hl="${a.id}" data-i="${i}">${t("show")}</button>` : ""}</div>`).join("")}
    </details>`).join("") : `<p class="ok">${t("noIssues")}</p>`;
  $("#passed").innerHTML = R.audits.filter((a) => a.pass).map((a) => `<li><span>✓</span>${esc(tx(a.title))} <small>${t("cat_" + a.cat).replace(/ \(.*\)/, "")}</small></li>`).join("");
}

function renderAI() {
  const out = $("#aiOut"), A = state.ai;
  if (!A) { out.className = "muted"; out.textContent = t("aiEmpty"); return; }
  const catName = { accessibility: "cat_a11y", performance: "cat_perf", "best-practices": "cat_bp", seo: "cat_seo" };
  out.className = "";
  out.innerHTML = `${state.aiDemo ? `<p class="note">${t("aiDemoNote")}</p>` : ""}<p class="summary">${esc(tx(A.summary))}</p>
    ${tx(A.quickWins)?.length ? `<h3>${t("quickWins")}</h3><ul class="wins">${tx(A.quickWins).map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : ""}
    <ol class="fixes">${A.fixes.map((f) => `<li><div class="fh"><span class="imp ${esc(f.impact)}">${t("impact_" + f.impact) || f.impact}</span><small>${t(catName[f.category] || "")?.replace(/ \(.*\)/, "")}</small></div>
      <b>${esc(tx(f.title))}</b><p>${esc(tx(f.why))}</p>
      <div class="ba"><div><small>${t("before")}</small><pre>${esc(f.before)}</pre></div><div><small>${t("after")}</small><pre>${esc(f.after)}</pre></div></div></li>`).join("")}</ol>
    ${A.fixedHtml ? `<div class="row"><button type="button" id="applyBtn" class="primary sm">${t("applyFixed")}</button><button type="button" id="copyBtn" class="ghost sm">${t("copyFixed")}</button></div>` : ""}`;
  if (A.fixedHtml) {
    $("#applyBtn").onclick = async () => {
      const prev = { ...state.result.scores };
      $("#html").value = A.fixedHtml; await runAudit({ keepAi: true, quiet: true });
      state.before = prev; renderResults(); $("#results").scrollIntoView({ behavior: "smooth", block: "start" });
    };
    $("#copyBtn").onclick = () => navigator.clipboard?.writeText(A.fixedHtml).then(() => toast(t("copied")));
  }
}

function render() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $(".skip").textContent = state.lang === "ko" ? "본문 바로가기" : "Skip to content";
  $("#html").placeholder = t("pastePh");
  renderResults(); renderAI();
}

/* ---------- 내보내기 ---------- */
function download(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); }
function reportMd() {
  const R = state.result; if (!R) return "";
  let md = `# ${t("appName")} — ${t("scores")}\n\n${new Date().toISOString().slice(0, 10)}\n\n| ${CATS.map((c) => t("cat_" + c)).join(" | ")} |\n|${CATS.map(() => "---").join("|")}|\n| ${CATS.map((c) => R.scores[c]).join(" | ")} |\n\n## ${t("issues")}\n\n`;
  R.audits.filter((a) => !a.pass).sort((a, b) => SEV[b.sev] - SEV[a.sev]).forEach((a) => {
    md += `### [${t("sev_" + a.sev)}] ${tx(a.title)} (${a.count})\n${tx(a.desc)}\n${a.snippets.map((s) => "- `" + s.replace(/`/g, "'") + "`").join("\n")}\n\n`;
  });
  if (state.ai) {
    md += `## ${t("ai")}\n\n${tx(state.ai.summary)}\n\n`;
    state.ai.fixes.forEach((f, i) => { md += `### ${i + 1}. ${tx(f.title)} (${f.impact})\n${tx(f.why)}\n\n\`\`\`html\n${f.after}\n\`\`\`\n\n`; });
  }
  return md;
}

/* ---------- 이벤트 ---------- */
function openKey() { $("#keyIn").value = state.key; $("#modelIn").value = state.model; $("#keyDlg").showModal(); }
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => {
  state.key = $("#keyIn").value.trim(); state.model = $("#modelIn").value.trim() || "gemini-2.5-flash";
  localStorage.setItem("wac.key", state.key); localStorage.setItem("wac.model", state.model); toast(t("saved"));
};
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; localStorage.setItem("wac.lang", state.lang); render(); };
document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
function showTab(name) {
  document.querySelectorAll(".tab").forEach((x) => { x.classList.toggle("on", x.dataset.tab === name); x.setAttribute("aria-selected", x.dataset.tab === name); });
  document.querySelectorAll(".pane").forEach((p) => (p.hidden = p.dataset.pane !== name));
}
$("#runBtn").onclick = () => runAudit();
$("#badBtn").onclick = () => { state.base = ""; $("#html").value = SAMPLES.BAD; showTab("paste"); runAudit(); };
$("#goodBtn").onclick = () => { state.base = ""; $("#html").value = SAMPLES.GOOD; showTab("paste"); runAudit(); };
$("#clearBtn").onclick = () => { state.base = ""; $("#html").value = ""; state.result = state.ai = state.before = null; $("#pv").srcdoc = ""; localStorage.removeItem("wac.html"); render(); };
$("#fileBtn").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  state.base = ""; $("#html").value = await f.text(); e.target.value = ""; showTab("paste"); toast(`${t("loaded")}: ${f.name}`); runAudit();
};
$("#urlEx").onclick = () => { $("#url").value = "https://raw.githubusercontent.com/djai32521/Expense_Receipts_Analytics/main/index.html"; };
$("#urlBtn").onclick = async () => {
  const u = $("#url").value.trim(); if (!u) return;
  status(t("fetching"), "busy");
  try {
    const r = await fetch(u, { mode: "cors" }); if (!r.ok) throw new Error(r.status);
    $("#html").value = await r.text();
    state.base = /raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/[^/]+\//.test(u) ? u.replace(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/[^/]+\/(.*?)[^/]*$/, "https://$1.github.io/$2/$3") : u;
    status(t("fetched"), "ok"); showTab("paste"); runAudit();
  } catch { status(t("corsFail"), "err"); }
};
$("#catFilter").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (b) { state.filter = b.dataset.cat; renderResults(); } });
$("#issues").addEventListener("click", (e) => { const b = e.target.closest("[data-hl]"); if (b) highlight(b.dataset.hl, +b.dataset.i); });
document.querySelectorAll("[data-dev]").forEach((b) => (b.onclick = () => {
  state.dev = b.dataset.dev; document.querySelectorAll("[data-dev]").forEach((x) => x.classList.toggle("on", x === b)); $("#pvwrap").classList.toggle("mobile", state.dev === "mobile");
}));
$("#aiBtn").onclick = aiFix;
$("#mdBtn").onclick = () => state.result ? download("web-audit-report.md", reportMd(), "text/markdown") : toast(t("needRun"));
$("#jsonBtn").onclick = () => state.result ? download("web-audit.json", JSON.stringify({ scores: state.result.scores, stats: state.result.stats, audits: state.result.audits.map(({ nodes, ...a }) => a), ai: state.ai }, null, 2), "application/json") : toast(t("needRun"));

/* ---------- 시작 ---------- */
render();
if (qs.has("demo")) {
  $("#html").value = qs.get("demo") === "good" ? SAMPLES.GOOD : SAMPLES.BAD;
  runAudit({ quiet: true }).then(() => { toast(t("demoLoaded")); if (qs.has("ai")) aiFix(); });
} else {
  const saved = localStorage.getItem("wac.html");
  if (saved) { $("#html").value = saved; runAudit({ quiet: true }); }
}
