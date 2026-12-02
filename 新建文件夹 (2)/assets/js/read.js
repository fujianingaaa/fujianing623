/* ============================================================
   阅读页：章节正文 + 上一章 / 下一章 + 字号调节 + 阅读进度
   ============================================================ */

const novelId = Number(getQuery("novel"));
const chapterNo = Number(getQuery("chapter") || 1);

const paper = document.getElementById("reader-paper");
const progressBar = document.getElementById("progress");
const sizeKey = "tomato-reader-size";

bindReaderTools();
window.addEventListener("scroll", updateProgress, { passive: true });
init();

async function init() {
  if (!novelId || !chapterNo) {
    renderError("缺少阅读参数", "请从作品详情页选择章节");
    return;
  }

  try {
    const [novelRes, chapterRes, listRes] = await Promise.all([
      api(`/novels?select=id,title,author&id=eq.${novelId}`),
      api(`/chapters?select=*&novel_id=eq.${novelId}&chapter_no=eq.${chapterNo}`),
      api(`/chapters?select=id,chapter_no,title&novel_id=eq.${novelId}&order=chapter_no.asc`),
    ]);

    const novel = novelRes.data[0];
    const chapter = chapterRes.data[0];

    if (!novel) {
      renderError("作品不存在", "该作品可能已下架");
      return;
    }
    if (!chapter) {
      renderError("章节不存在", `《${novel.title}》中没有第 ${chapterNo} 章`);
      return;
    }

    render(novel, chapter, listRes.data);
  } catch (err) {
    renderError("数据加载失败", err.message);
  }
}

function render(novel, chapter, chapters) {
  document.title = `${chapter.title} · ${novel.title}`;
  document.getElementById("reader-title").textContent = `${novel.title} · 第 ${chapter.chapter_no} 章`;
  document.getElementById("back-link").href = `detail.html?id=${novel.id}`;

  const index = chapters.findIndex((c) => c.chapter_no === chapter.chapter_no);
  const prev = index > 0 ? chapters[index - 1] : null;
  const next = index >= 0 && index < chapters.length - 1 ? chapters[index + 1] : null;

  const paragraphs = (chapter.content || "本章暂无正文。")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join("");

  paper.innerHTML = `
    <h1>${escapeHtml(chapter.title)}</h1>
    <div class="reader-meta">
      <span>第 ${chapter.chapter_no} 章</span>
      <span>·</span>
      <span>${formatWords(chapter.word_count)}</span>
      <span>·</span>
      <span>${formatDate(chapter.published_at)}</span>
      <span>·</span>
      <span>${chapter.is_free ? "免费章节" : "付费章节"}</span>
    </div>

    <div class="prose">${paragraphs}</div>

    <nav class="chapter-nav">
      ${
        prev
          ? `<a class="nav-btn" href="read.html?novel=${novel.id}&chapter=${prev.chapter_no}">‹ 上一章</a>`
          : `<span class="nav-btn disabled">‹ 上一章</span>`
      }
      <a class="nav-btn" href="detail.html?id=${novel.id}#chapters">目录</a>
      ${
        next
          ? `<a class="nav-btn primary" href="read.html?novel=${novel.id}&chapter=${next.chapter_no}">下一章 ›</a>`
          : `<span class="nav-btn primary disabled">下一章 ›</span>`
      }
    </nav>`;

  applyFontSize(localStorage.getItem(sizeKey) || "normal");
  updateProgress();
  window.scrollTo({ top: 0 });
}

function bindReaderTools() {
  document.querySelectorAll(".tool-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const size = btn.dataset.size;
      localStorage.setItem(sizeKey, size);
      applyFontSize(size);
    });
  });
}

function applyFontSize(size) {
  const prose = paper.querySelector(".prose");
  if (!prose) return;
  prose.classList.toggle("is-small", size === "small");
  prose.classList.toggle("is-large", size === "large");
}

function updateProgress() {
  const height = document.documentElement.scrollHeight - window.innerHeight;
  const percent = height > 0 ? (window.scrollY / height) * 100 : 0;
  progressBar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
}

function renderError(title, desc) {
  paper.innerHTML = `
    <div class="state">
      <div class="state-code">404</div>
      <strong>${escapeHtml(title)}</strong>
      <div>${escapeHtml(desc)}</div>
      <p style="margin-top:18px"><a class="btn btn-ghost" href="index.html">返回书城</a></p>
    </div>`;
}
