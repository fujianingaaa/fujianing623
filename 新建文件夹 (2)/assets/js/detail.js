/* ============================================================
   详情页：作品信息 + 章节目录 + 书评
   ============================================================ */

const novelId = Number(getQuery("id"));
const root = document.getElementById("detail-root");

renderHeader("shelf");
init();

async function init() {
  if (!novelId) {
    renderError("缺少作品编号", "请从书城选择一本书");
    return;
  }

  try {
    const [novelRes, chaptersRes, commentsRes] = await Promise.all([
      api(`/novels?select=*&id=eq.${novelId}`),
      api(
        `/chapters?select=id,chapter_no,title,word_count,is_free&novel_id=eq.${novelId}&order=chapter_no.asc`
      ),
      api(`/comments?select=*&novel_id=eq.${novelId}&order=created_at.desc`),
    ]);

    const novel = novelRes.data[0];
    if (!novel) {
      renderError("作品不存在", "该作品可能已下架");
      return;
    }

    render(novel, chaptersRes.data, commentsRes.data);
  } catch (err) {
    renderError("数据加载失败", err.message);
  }
}

function render(novel, chapters, comments) {
  document.title = `${novel.title} · 番茄书城`;
  document.getElementById("crumb-title").textContent = novel.title;

  const firstChapter = chapters[0]?.chapter_no;
  const readHref = firstChapter
    ? `read.html?novel=${novel.id}&chapter=${firstChapter}`
    : "index.html";

  root.innerHTML = `
    <section class="book-hero">
      <div class="detail-cover">
        <img src="${escapeHtml(novel.cover_url || "")}" alt="${escapeHtml(novel.title)}封面" />
      </div>
      <div class="detail-info">
        <h1>${escapeHtml(novel.title)}</h1>
        <div class="detail-sub">
          <span>${escapeHtml(novel.author)}</span>
          <span class="sep">·</span>
          <span class="tag tag-cat" style="position:static">${escapeHtml(novel.category)}</span>
          <span class="tag tag-status ${statusClass(novel.status)}" style="position:static">${statusLabel(
    novel.status
  )}</span>
        </div>

        <div class="stat-row">
          <div><strong>${Number(novel.rating).toFixed(1)}</strong><span>评分（0-10）</span></div>
          <div><strong>${formatWords(novel.word_count)}</strong><span>总字数</span></div>
          <div><strong>${chapters.length}</strong><span>章节</span></div>
          <div><strong>${comments.length}</strong><span>书评</span></div>
          <div><strong>${formatDate(novel.created_at)}</strong><span>上架日期</span></div>
        </div>

        <p class="detail-intro">${escapeHtml(novel.intro || "暂无简介")}</p>

        <div class="detail-actions">
          <a class="btn btn-primary" href="${readHref}">${firstChapter ? "开始阅读" : "暂无章节"}</a>
          <a class="btn btn-ghost" href="#comments">查看书评</a>
        </div>
      </div>
    </section>

    <section class="section" id="chapters">
      <div class="section-head">
        <h2>目录</h2>
        <span class="count">共 ${chapters.length} 章 · 最新章节：${
    chapters.length ? `第 ${chapters[chapters.length - 1].chapter_no} 章` : "暂无"
  }</span>
      </div>
      <div class="panel">
        ${
          chapters.length
            ? chapters
                .map(
                  (c) => `
                  <a class="chapter-row" href="read.html?novel=${novel.id}&chapter=${c.chapter_no}">
                    <span class="chapter-no">第 ${c.chapter_no} 章</span>
                    <span class="chapter-title">${escapeHtml(c.title)}</span>
                    <span class="chapter-word">${formatWords(c.word_count)}</span>
                    <span class="free-tag ${c.is_free ? "" : "paid"}">${c.is_free ? "免费" : "付费"}</span>
                  </a>`
                )
                .join("")
            : `<div class="state"><strong>还没有发布章节</strong>作者正在努力码字中</div>`
        }
      </div>
    </section>

    <section class="section" id="comments">
      <div class="section-head">
        <h2>书评</h2>
        <span class="count">共 ${comments.length} 条</span>
      </div>
      <div class="comment-list">
        ${
          comments.length
            ? comments.map(commentCard).join("")
            : `<div class="state"><strong>还没有书评</strong>读完来写第一条吧</div>`
        }
      </div>
    </section>`;
}

function commentCard(comment) {
  const initial = String(comment.nickname || "读").slice(0, 1);
  return `
    <article class="comment">
      <div class="avatar">${escapeHtml(initial)}</div>
      <div class="comment-main">
        <div class="comment-top">
          <strong>${escapeHtml(comment.nickname)}</strong>
          ${starsHtml(comment.rating, 5)}
          <span>${formatDate(comment.created_at)}</span>
        </div>
        <p class="comment-text">${escapeHtml(comment.content)}</p>
      </div>
    </article>`;
}

function renderError(title, desc) {
  root.innerHTML = `
    <div class="state">
      <div class="state-code">404</div>
      <strong>${escapeHtml(title)}</strong>
      <div>${escapeHtml(desc)}</div>
      <p style="margin-top:18px"><a class="btn btn-ghost" href="index.html">返回书城</a></p>
    </div>`;
}
