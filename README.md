# Zhikai Su · Academic Profile & CV

中英文双语学术个人主页与可打印双页 A4 简历，直接面向 GitHub Pages 静态托管优化。

## 目录结构

```text
.
├── .nojekyll               # GitHub Pages 禁用 Jekyll
├── .gitignore              # 忽略系统临时文件
├── index.html              # 英文主页（默认）
├── zh.html                 # 中文主页
├── Zhikai-Su.pdf           # 英文版 PDF 简历
├── Zhikai-Su-zh.pdf        # 中文版 PDF 简历
├── data/
│   └── papers.json         # 所有论文的唯一数据源（中英文标题/作者/状态/图注/链接）
├── scripts/
│   └── sync_papers.py      # 一键把 data/papers.json 同步写入 index.html 和 zh.html
└── assets/
    ├── css/style.css       # 全局与打印样式（A4 双页）
    ├── js/site.js          # 导航高亮、移动端菜单、课程展开打印、原图弹窗
    ├── fonts/              # 本地打包字体（Newsreader / Source Sans 3）
    ├── og/
    │   └── og-card.png     # 1200×630 社交分享卡片（LinkedIn / 微信 / Slack / X）
    └── img/
        ├── portrait/       # 个人头像 zhikai-su.jpg
        ├── icons/          # 站标与研究方向图标（mark/field/generative/science/optimization）
        ├── previews/       # 每篇论文左侧缩略图（*-preview.svg / png）
        └── papers/         # 每篇论文的原图，按论文 id 单独分文件夹
            ├── infrared/
            ├── materials/
            ├── wind/
            ├── molecular/
            └── manifold/
```

## 常用维护操作

### 1. 直接覆盖某张图片
把同名文件放回对应目录覆盖即可，**不用改任何代码**：
- **头像**：`assets/img/portrait/zhikai-su.jpg`
- **分享卡片**（推荐 `1200×630`）：`assets/og/og-card.png`
- **某篇论文缩略图**：`assets/img/previews/<文件名>`
- **某篇论文原图**：`assets/img/papers/<论文id>/<文件名>`

### 2. 新增一篇论文 / 更新论文状态与链接
只需改 **`data/papers.json`**，然后运行一条命令即可同时更新中英文两页：

1. 将缩略图放入 `assets/img/previews/your-paper-preview.svg`（或 `.png`）；
2. 将原图放入 `assets/img/papers/your-paper/fig1.png`（可放多张）；
3. 在 `data/papers.json` 中新增一条对象（复制现有任意一条修改，注意 `id` 唯一）：
   ```json
   {
     "id": "your-paper",
     "title": "Your Paper Title",
     "venue": "ICLR 2027",
     "venue_link": { "label": "arXiv", "url": "https://arxiv.org/abs/xxxx.xxxxx" },
     "extra": { "en": "Accepted · Co-first author", "zh": "已录用 · 共同第一作者" },
     "authors": [
       { "name": "Zhikai Su", "me": true, "cofirst": true },
       { "name": "Advisor Name", "corresponding": true }
     ],
     "preview": "assets/img/previews/your-paper-preview.svg",
     "preview_label": { "en": "Short label", "zh": "简称" },
     "figures": [
       {
         "file": "assets/img/papers/your-paper/fig1.png",
         "source": "https://arxiv.org/abs/xxxx.xxxxx",
         "label": { "en": "Method", "zh": "方法框架" },
         "number": { "en": "Fig. 1", "zh": "图 1" },
         "info": { "en": "English caption.", "zh": "中文图注。" }
       }
     ]
   }
   ```
4. 在根目录运行同步脚本（仅用 Python 3 标准库，会自动校验所有图片路径是否存在）：
   ```bash
   python3 scripts/sync_papers.py
   ```
   仅校验不修改文件：
   ```bash
   python3 scripts/sync_papers.py --check
   ```

> 注：如果某篇论文也在 `Research Experience` 里展示，记得同步在 `index.html` 与 `zh.html` 的 `#experience` 区块新增对应项目说明（`href="#your-paper"` 会自动锚点跳转到论文卡片）。

### 3. 更新 PDF 简历
用 Chrome / Edge / Safari 打开 `index.html`（或 `zh.html`），按 `Cmd + P` 打印并保存为 `Zhikai-Su.pdf`（或 `Zhikai-Su-zh.pdf`）：
- 纸张大小：**A4**
- 页边距：**默认 / 无**（样式表内已设定 `@page { size: A4; margin: 12mm 12.5mm; }`）
- **取消勾选**“页眉和页脚”
- **勾选**“背景图形”

### 4. 部署到 GitHub Pages & 绑定真名网址
1. 将本目录推送到 `https://github.com/zhikai-su/zhikai-su.github.io.git`。
2. 仓库 `Settings → Pages` → Source 选择 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`。
3. **如以后改用自定义域名**：
   - 替换 `index.html` 与 `zh.html` `<head>` 中的 `https://zhikai-su.github.io`（用于 `canonical`、`og:url`、`og:image`、`twitter:image`）；
   - 在根目录新建 `CNAME` 文件，内容只写你的域名（例如 `zhikaisu.com`）。
