# AGENTS.md

高级网页设计课程作业仓库（付佳宁 · 24002120623）。以静态 HTML/CSS/JS 练习页为主，外加一个全栈课程项目。

## 仓库结构（易混淆）

- 根目录 `index.html` = 课堂目录首页，聚合所有练习页的卡片入口。新建页面应在其中补一个卡片（见 `fjn_prompt.md` 的约定）。
- `fujianing/` = 主要全栈项目（Node.js + Express + MySQL）。它是**嵌套的独立 git 仓库**，有自己的 `AGENTS.md` 与 `fjn_` 命名规则；改它之前先读 `fujianing/AGENTS.md`。
- `db/` = 独立的小型 Express 服务（端口 3004），为 `poems.html` 提供 `db.json` 数据并代理 gitee 图片。
- `333/`、`24002120623fujianing/`、`新建文件夹/`、`新建文件夹 (2)/`、`日期代码/` = 历史/重复的练习快照，非权威副本。
- `swiper/`、`cdn/` = 外部库（swiper / lucide / font awesome）。`swiper/` 已被 gitignore（从 CDN 解压得到）。

## 命令

- 根目录无 package.json，无构建/测试/lint。静态页直接双击用浏览器打开即可。
- fujianing 后端：`cd fujianing/backend && npm i && npm start`（或运行 `fujianing/start.bat`）。启动 http://localhost:8623，托管 `frontend/` 并暴露 `/api/*`。需 MySQL；建表/数据见 `backend/fjn_database.md`，凭据在 `backend/.env`（已 gitignore）。
- db 服务：`cd db && node server.js` → http://localhost:3004。

## 命名约定（与默认不同）

- 根目录页面：CSS 类名 / id / JS 变量统一 `cr_` 前缀（见 `fjn_prompt.md`）。
- `fujianing/`：全部 `fjn_` 前缀；`fjn_interface.md`、`fjn_database.md`、`fujianing_prompt.md` 只追加不覆盖。完整规则见 `fujianing/AGENTS.md`。

## 注意事项

- `fujianing/backend/.env` 运行时必需但已被 gitignore，含数据库与 AI API 密钥，切勿提交。
- `swiper/`、`node_modules/` 均已 gitignore，不要加入版本管理。
- 接口统一 JSON 格式 `{ code, msg, data }`（`code=0` 成功），见 `fujianing/AGENTS.md`。
