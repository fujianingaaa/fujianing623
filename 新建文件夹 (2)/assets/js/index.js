/* ============================================================
   首页：推荐位 + 分类筛选 + 搜索 + 排序 + 分页
   ============================================================ */

const state = {
  page: 1,
  size: 6,
  category: "全部",
  sort: "rating.desc",
  q: "",
};

const grid = document.getElementById("novel-grid");
const pager = document.getElementById("pager");
const hint = document.getElementById("result-hint");
const searchInput = document.getElementById("search-input");
const sortSelect = document.getElementById("sort-select");
const chipsBox = document.getElementById("category-chips");
const spotlightBox = document.getElementById("spotlight");

init();

async function init() {
  renderHeader("home");
  renderChips();
  bindEvents();
  showSkeleton(grid, state.size);
  await Promise.all([loadStats(), loadSpotlight(), loadNovels()]);
}

function renderChips() {
  chipsBox.innerHTML = CATEGORIES.map(
    (name) =>
      `<button class="chip ${name === state.category ? "active" : ""}" data-category="${escapeHtml(
        name
      )}">${escapeHtml(name)}</button>`
  ).join("");
}

function bindEvents() {
  chipsBox.addEventListener("click", (event) => {
    const btn = event.target.closest(".chip");
    if (!btn) return;
    state.category = btn.dataset.category;
    state.page = 1;
    chipsBox.querySelectorAll(".chip").forEach((el) => el.classList.toggle("active", el === btn));
    loadNovels();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    state.page = 1;
    loadNovels();
  });

  let timer = null;
  searchInput.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = searchInput.value.trim();
      state.page = 1;
      loadNovels();
    }, 320);
  });
}

/** 拼接筛选条件（PostgREST 语法） */
function filterQuery() {
  const params = [];
  if (state.category !== "全部") {
    params.push(`category=eq.${encodeURIComponent(state.category)}`);
  }
  if (state.q) {
    const keyword = encodeURIComponent(`*${state.q}*`);
    params.push(`or=(title.ilike.${keyword},author.ilike.${keyword})`);
  }
  return params.join("&");
}

async function loadNovels() {
  showSkeleton(grid, state.size);
  pager.innerHTML = "";
  hint.textContent = "正在加载…";

  const query = [
    "select=*",
    filterQuery(),
    `order=${state.sort}`,
    `limit=${state.size}`,
    `offset=${(state.page - 1) * state.size}`,
  ]
    .filter(Boolean)
    .join("&");

  try {
    const { data, headers } = await api(`/novels?${query}`, {
      headers: { Prefer: "count=exact" },
    });
    const total = totalFrom(headers);
    const pages = Math.max(1, Math.ceil(total / state.size));

    if (!data.length) {
      showState(grid, {
        code: "0",
        title: "没有找到相关作品",
        desc: "换个关键词或分类再试试吧",
      });
      hint.textContent = "共 0 部作品";
      return;
    }

    grid.innerHTML = data.map(bookCard).join("");
    renderPager(pages);
    hint.textContent = `共 ${total} 部作品 · 第 ${state.page} / ${pages} 页`;
  } catch (err) {
    showState(grid, { title: "数据加载失败", desc: err.message });
    hint.textContent = "加载失败";
  }
}

function bookCard(novel) {
  return `
    <a class="book-card" href="detail.html?id=${novel.id}">
      <div class="book-cover">
        <img src="${escapeHtml(novel.cover_url || "")}" alt="${escapeHtml(novel.title)}封面" loading="lazy" />
        <span class="tag tag-cat">${escapeHtml(novel.category)}</span>
        <span class="tag tag-status ${statusClass(novel.status)}">${statusLabel(novel.status)}</span>
      </div>
      <div class="book-body">
        <div class="book-title">${escapeHtml(novel.title)}</div>
        <div class="book-meta">
          <span>${escapeHtml(novel.author)}</span>
          <span class="rating">★ ${Number(novel.rating).toFixed(1)}</span>
        </div>
        <div class="book-meta">
          <span>${starsHtml(novel.rating)}</span>
          <span>${formatWords(novel.word_count)}</span>
        </div>
      </div>
    </a>`;
}

function renderPager(pages) {
  if (pages <= 1) {
    pager.innerHTML = "";
    return;
  }

  const items = [];
  if (state.page > 1) items.push({ label: "上一页", page: state.page - 1 });

  const windowPages = [];
  const start = Math.max(1, Math.min(state.page - 2, pages - 4));
  for (let i = start; i < start + 5 && i <= pages; i += 1) windowPages.push(i);

  windowPages.forEach((page) => {
    items.push({ label: String(page), page, active: page === state.page });
  });

  if (state.page < pages) items.push({ label: "下一页", page: state.page + 1 });

  pager.innerHTML = items
    .map(
      (item) =>
        `<button data-page="${item.page}" class="${item.active ? "active" : ""}">${item.label}</button>`
    )
    .join("");

  pager.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.page = Number(btn.dataset.page);
      loadNovels();
      document.getElementById("shelf").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

async function loadSpotlight() {
  try {
    const { data } = await api("/novels?select=*&order=rating.desc&limit=1");
    const novel = data[0];
    if (!novel) return;

    spotlightBox.innerHTML = `
      <a class="spotlight" href="detail.html?id=${novel.id}">
        <div class="spotlight-cover">
          <img src="${escapeHtml(novel.cover_url || "")}" alt="${escapeHtml(novel.title)}封面" />
          <span class="spotlight-badge">编辑推荐</span>
        </div>
        <div class="spotlight-body">
          <h3>${escapeHtml(novel.title)}</h3>
          <p class="spotlight-author">${escapeHtml(novel.author)} · ${escapeHtml(novel.category)}</p>
          <p class="spotlight-intro">${escapeHtml(novel.intro || "")}</p>
          <div class="spotlight-foot">
            <span class="rating">★ ${Number(novel.rating).toFixed(1)}</span>
            <span>${statusLabel(novel.status)}</span>
            <span>${formatWords(novel.word_count)}</span>
          </div>
        </div>
      </a>`;

    document.getElementById("hero-read").href = `detail.html?id=${novel.id}`;
  } catch (err) {
    spotlightBox.innerHTML = `<div class="state"><strong>推荐位加载失败</strong>${escapeHtml(err.message)}</div>`;
  }
}

async function loadStats() {
  const countOf = async (table) => {
    const { headers } = await api(`/${table}?select=id&limit=1`, {
      headers: { Prefer: "count=exact" },
    });
    return totalFrom(headers);
  };

  try {
    const [novels, chapters, comments] = await Promise.all([
      countOf("novels"),
      countOf("chapters"),
      countOf("comments"),
    ]);
    document.getElementById("stat-novels").textContent = novels;
    document.getElementById("stat-chapters").textContent = chapters;
    document.getElementById("stat-comments").textContent = comments;
  } catch {
    ["stat-novels", "stat-chapters", "stat-comments"].forEach((id) => {
      document.getElementById(id).textContent = "—";
    });
  }
}
