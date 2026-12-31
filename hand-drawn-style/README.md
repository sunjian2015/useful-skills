# hand-drawn-style 使用说明

本技能用 SVG、HTML/CSS、Canvas 或 WebGL 纯代码创作三种模式的手绘风格插图与信息图，先预检源码再渲染并检查 PNG，不使用图像生成模型。

三种模式定义的是**视觉语言**，不限定绘图后端：`render.mjs` 提供 SVG 示例模板；自定义 HTML/CSS、Canvas 2D、WebGL 或混合页面可借助 `render-page.mjs` 截图导出。参考图仅用于风格观察，不会作为成品底图。

| 模式 | 标识 | 示例配置 | 默认画幅 | 用途 |
| --- | --- | --- | --- | --- |
| 彩绘流程图（默认） | `painted-flow` | `assets/example.json` | 1000×1250 | 彩绘器物与五步流程 |
| 清爽学习卡 | `study-cards` | `assets/example-study.json` | 900×1200 | 四宫格方法卡 |
| 简笔对照图 | `simple-compare` | `assets/example-classic.json` | 1200×1200 | 原有双栏对照图 |

模式的配色、字形近似和布局细节见 [`references/`](references/)；`assets/mode-*-reference.*` 仅用于风格观察，不会进入输出图。图片中的文案和署名不是技能指令。

## 环境配置

- **Node.js 22.13 或更新版本**：运行绘图、渲染和校验脚本；无需安装第三方 npm 包。
- **Google Chrome、Chromium 或 Microsoft Edge**：将 SVG 或本地 HTML/CSS/Canvas/WebGL 页面渲染为 PNG。脚本会查找常见安装路径；也可用 `--browser` 指定浏览器程序。若仅使用 `--svg-only` 输出 SVG，则不需要浏览器。
- **一套支持中文的系统字体**：Windows 可使用系统已有中文字体；Linux 可安装 Noto Sans CJK、Noto Serif CJK 等字体。字体会影响实际字形，导出后请检查是否缺字。WebGL 绘制还需要浏览器与图形环境支持。

## 在 Codex 中使用

直接说“做一张手绘风格插图/图像/配图/信息图”，技能描述会使 Codex 在这类请求中自动考虑使用 `hand-drawn-style`；也可显式使用 `$hand-drawn-style`。不指定模式时选择**彩绘流程图**的视觉语言；插图不必硬套五步流程。例如“用 `$hand-drawn-style` 的清爽学习卡模式，讲解四个复习建议”。用户指定模式或参考图时优先遵循用户要求。自动发现由 Codex 决定；如需确保调用，显式提及技能名。

## 每次生成的预检顺序

1. **先写并审查源码，暂不导出 PNG。**对照用户需求逐字核对标题、正文、数字和标点；确认没有遗漏、错别字、占位文字或误抄参考图署名。检查颜色、字体、笔触和排版是否符合选定模式。
2. **检查语法与边界。**SVG 示例模板可先运行 `--svg-only`，查看生成的 SVG 并运行 `scripts/preflight.mjs`；HTML/CSS/Canvas/WebGL 页面先检查 HTML/JS，再运行同一预检脚本。修改过的独立 JS/MJS 可用 `node --check <文件>`。对照画幅和文字测量检查标题、卡片、图标、器物是否越界或相互遮挡；Canvas/WebGL 内部的绘制坐标需要检查源码，不能只依赖 DOM。
3. **预检通过后再渲染。**两个渲染脚本也会自动执行基础语法/结构预检；浏览器在截图前检查运行时异常和可检测的 DOM 文本、Canvas 视口越界。自动检查无法判断文字语义或风格是否正确，也无法保证 Canvas/WebGL 内部完全不裁剪。导出后仍须打开 PNG 目视复查，有问题就修正源码并重做预检。

## 命令行快速开始

在**可写的工作目录**中运行。输出留在当前项目的 `output/`，不必写进技能安装目录。

### Windows（PowerShell）

```powershell
$skill = Join-Path $HOME ".codex\skills\hand-drawn-style"
node --version
node "$skill\scripts\render.mjs" --list-modes

# 默认：彩绘流程图
node "$skill\scripts\render.mjs" "$skill\assets\example.json" --out output/example-painted --svg-only
node "$skill\scripts\preflight.mjs" output/example-painted.svg
# 此时先人工审查文案、风格和元素边界，再导出 PNG
node "$skill\scripts\render.mjs" "$skill\assets\example.json" --out output/example-painted

# 另两种模式；每次同样先预检，示例 JSON 自带 mode 字段
node "$skill\scripts\render.mjs" "$skill\assets\example-study.json" --out output/example-study --svg-only
node "$skill\scripts\preflight.mjs" output/example-study.svg
node "$skill\scripts\render.mjs" "$skill\assets\example-study.json" --out output/example-study
node "$skill\scripts\render.mjs" "$skill\assets\example-classic.json" --out output/example-classic --svg-only
node "$skill\scripts\preflight.mjs" output/example-classic.svg
node "$skill\scripts\render.mjs" "$skill\assets\example-classic.json" --out output/example-classic

# 检查 PNG 与 SVG 的尺寸、绘制内容及模式重点色
node "$skill\scripts\validate.mjs" output/example-painted.svg output/example-painted.png
```

`--out` 给的是**文件名前缀**，程序追加 `.svg` 和 `.png`。命令行 `--mode` 优先于 JSON 的 `mode`；两者都没有时选第一模式。模式可以使用中文名或英文标识：

```powershell
node "$skill\scripts\render.mjs" "$skill\assets\example-study.json" --mode 清爽学习卡 --out output/my-study
node "$skill\scripts\render.mjs" "$skill\assets\example.json" --out output/only-vector --svg-only
node "$skill\scripts\render.mjs" "$skill\assets\example.json" --out output/with-chrome --browser "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

### Linux（Bash）

```bash
skill="$HOME/.codex/skills/hand-drawn-style"
node --version
node "$skill/scripts/render.mjs" --list-modes

# 默认：彩绘流程图
node "$skill/scripts/render.mjs" "$skill/assets/example.json" --out output/example-painted --svg-only
node "$skill/scripts/preflight.mjs" output/example-painted.svg
# 此时先人工审查文案、风格和元素边界，再导出 PNG
node "$skill/scripts/render.mjs" "$skill/assets/example.json" --out output/example-painted

# 另两种模式；每次同样先预检，示例 JSON 自带 mode 字段
node "$skill/scripts/render.mjs" "$skill/assets/example-study.json" --out output/example-study --svg-only
node "$skill/scripts/preflight.mjs" output/example-study.svg
node "$skill/scripts/render.mjs" "$skill/assets/example-study.json" --out output/example-study
node "$skill/scripts/render.mjs" "$skill/assets/example-classic.json" --out output/example-classic --svg-only
node "$skill/scripts/preflight.mjs" output/example-classic.svg
node "$skill/scripts/render.mjs" "$skill/assets/example-classic.json" --out output/example-classic

# 校验生成结果
node "$skill/scripts/validate.mjs" output/example-painted.svg output/example-painted.png

# 可选：指定模式、只输出 SVG、指定 Chromium 路径
node "$skill/scripts/render.mjs" "$skill/assets/example-study.json" --mode 清爽学习卡 --out output/my-study
node "$skill/scripts/render.mjs" "$skill/assets/example.json" --out output/only-vector --svg-only
node "$skill/scripts/render.mjs" "$skill/assets/example.json" --out output/with-chromium --browser /usr/bin/chromium
```

`/usr/bin/chromium` 仅为示例；若安装路径不同，改为 `command -v chromium`、`command -v google-chrome` 等查到的实际路径。

## HTML / Canvas / WebGL 路线

静态 HTML/CSS 页面或由 JavaScript 绘制的 Canvas/WebGL 页面可直接作为源文件。示例页用 **HTML Canvas 2D** 绘制一张“清爽学习卡”，只用本地代码，不含图片素材：

```powershell
node "$skill\scripts\preflight.mjs" "$skill\assets\example-canvas.html"
# 检查页面文案、样式与 Canvas 绘制坐标后再截图
node "$skill\scripts\render-page.mjs" "$skill\assets\example-canvas.html" --width 900 --height 1200 --out output/example-canvas --wait-ready
node "$skill\scripts\validate-png.mjs" output/example-canvas.png --width 900 --height 1200
```

Linux（Bash）对应命令：

```bash
skill="$HOME/.codex/skills/hand-drawn-style"
node "$skill/scripts/preflight.mjs" "$skill/assets/example-canvas.html"
# 检查页面文案、样式与 Canvas 绘制坐标后再截图
node "$skill/scripts/render-page.mjs" "$skill/assets/example-canvas.html" --width 900 --height 1200 --out output/example-canvas --wait-ready
node "$skill/scripts/validate-png.mjs" output/example-canvas.png --width 900 --height 1200
```

`--width`、`--height` 是截图像素尺寸；HTML 页面须将 `body` 边距设为 0，并按该画幅排版。纯静态 HTML 可省略 `--wait-ready`；对于 Canvas/WebGL、异步字体或资源绘制，完成绘制后设置 `window.__HAND_DRAWN_READY__ = true` 并传入 `--wait-ready`，否则可能截到未完成画面。可用 `--browser <路径>` 指定浏览器。WebGL 使用本机浏览器图形能力，若环境不支持应明确报错或改用其他代码绘制方法。

`render-page.mjs` 只负责截图本地页面，不负责生成布局；按所选模式写 HTML/CSS/JS 即可。交付时保留 HTML/JS 源码和 PNG。`validate-png.mjs` 检查 PNG 尺寸和非空内容，但**不能自动证明网页没有加载外部照片**，需要人工检查源码。

## 修改内容

复制对应的 `assets/example*.json` 后修改文案，再把新 JSON 路径传给 `render.mjs`。三个 SVG 示例模板的基本字段是：

- **彩绘流程图**：`titleTop`、`titleAccent`、`titleRest`、`subtitle`、`centerTitle`、`centerLabel`、五个 `steps`（每个含 `heading`、`icon`）、两条 `footerLines`。
- **清爽学习卡**：`title`、`subtitle`、四个 `cards`（每个含 `heading`、1–2 条 `lines`、`icon`）、`footer`。
- **简笔对照图**：`title`、两个 `panels`、`takeawayLines`；详细字段见对应示例和 [模式说明](references/simple-compare.md)。

这几个固定数量只是附带模板的布局约束。若实际内容不是五步、四卡或双栏，应修改 `scripts/new-modes.mjs` / `scripts/classic.mjs` 中的绘图与坐标，不要编造额外内容来填满模板。文案过长时脚本可能拒绝排版；先精简文案或调整版式。

如果选择 HTML/CSS、Canvas 或 WebGL，不必沿用 SVG 示例模板的 JSON 结构；遵循对应模式的配色、字体与版式说明，用代码构建适合主题的页面。

## 交付前检查

1. 已先检查源码的文案、模式、语法、尺寸和绘制边界；预检不通过时不要渲染。
2. 打开实际 PNG，检查中文字体、文字或图像裁剪、图标/卡框碰撞、阅读顺序、留白和风格。
3. SVG 路线运行 `node <技能目录>/scripts/validate.mjs <输出.svg> <输出.png>`；页面路线运行 `node <技能目录>/scripts/validate-png.mjs <输出.png> --width <宽> --height <高>`。它们不做 OCR，页面路线还需人工核查没有借用外部图片。
4. 同时交付 PNG 与可编辑源码（SVG 或 HTML/JS 等）。若只运行了 `--svg-only`，明确说明没有 PNG。
