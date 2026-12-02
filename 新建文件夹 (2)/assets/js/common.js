/* ============================================================
   公共工具：导航、格式化、骨架屏、空态
   ============================================================ */

const CATEGORIES = ["全部", "都市", "玄幻", "悬疑", "言情", "科幻", "历史", "古言"];

/** HTML 转义，防止数据库内容破坏页面结构 */
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

/** 字数格式化：1284000 -> 128.4万字 */
function formatWords(n) {
  const num = Number(n) || 0;
  if (num >= 10000) {
    const wan = num / 10000;
    return `${wan >= 100 ? Math.round(wan) : wan.toFixed(1).replace(/\.0$/, "")}万字`;
  }
  return `${num}字`;
}

function statusLabel(status) {
  return status === "completed" ? "已完结" : "连载中";
}

function statusClass(status) {
  return status === "completed" ? "tag-completed" : "tag-ongoing";
}

/** 0-10 分转星级宽度百分比 */
function starWidth(rating) {
  const percent = (Number(rating) / 10) * 100;
  return Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
}

/** 五星（支持小数填充），ratingScale 表示满分：10 或 5 */
function starsHtml(rating, ratingScale = 10) {
  const score = Number(rating) || 0;
  const width = Math.max(0, Math.min(100, (score / ratingScale) * 100));
  return `<span class="stars" title="${score} 分"><span class="stars-fill" style="width:${width}%">★★★★★</span>★★★★★</span>`;
}

/** 读取 URL 查询参数 */
function getQuery(name) {
  return new URLSearchParams(location.search).get(name);
}

/** 日期格式化：2026-11-27 -> 2026.11.27 */
function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
}

/** 统一渲染顶部导航 */
function renderHeader(active = "home") {
  const box = document.getElementById("site-header");
  if (!box) return;
  box.innerHTML = `
    <div class="container header-inner">
      <a class="brand" href="index.html">
        <span class="brand-mark">番</span>
        <span class="brand-text">番茄书城<small>Tomato Novels</small></span>
      </a>
      <nav class="nav">
        <a href="index.html" class="${active === "home" ? "active" : ""}">首页</a>
        <a href="index.html#shelf" class="${active === "shelf" ? "active" : ""}">作品库</a>
      </nav>
      <div class="header-meta"><span class="dot"></span>Supabase 实时数据</div>
    </div>`;
}

/** 骨架屏 */
function showSkeleton(container, count = 6) {
  container.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="book-card">
        <div class="skel skel-cover"></div>
        <div class="skel skel-line" style="width:70%"></div>
        <div class="skel skel-line" style="width:45%;margin-top:0"></div>
      </div>`
    )
    .join("");
}

/** 空态 / 错误态 */
function showState(container, { title, desc = "", code = "" }) {
  container.innerHTML = `
    <div class="state">
      ${code ? `<div class="state-code">${escapeHtml(code)}</div>` : ""}
      <strong>${escapeHtml(title)}</strong>
      ${desc ? `<div>${escapeHtml(desc)}</div>` : ""}
    </div>`;
}
