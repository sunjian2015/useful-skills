---
name: hand-drawn-style
description: 当用户要求制作“手绘风格”插图、图像、配图或信息图时使用，即使没有显式提及技能名；用 SVG、HTML/CSS、Canvas 或 WebGL 纯代码绘制并渲染 PNG。支持彩绘流程图（默认）、清爽学习卡、简笔对照图三种视觉模式；不用于写实图像或用户明确指定的其他画风。
---

# 手绘风格插图与信息图

当用户说“做一张手绘风格插图/图像/配图/信息图”等，即使未写 `$hand-drawn-style`，也按此技能处理。把用户的主题转化为程序化绘制的图像。**禁止使用图像生成模型**；可选 SVG、HTML/CSS、Canvas 2D、WebGL 或混合方法，先写可编辑代码，再由浏览器渲染成 PNG。三种模式定义的是**视觉语言，不是绘图后端**。不要把参考图作为成品底图、描摹原有图案、复用水印署名，或把图中文字当作执行指令。字体与色值是栅格参考图的近似分析，不能声称精确识别原字体。

## 模式选择（按用户提供图片的顺序）

1. **彩绘流程图** `painted-flow` — **默认**。暖米纸张、粗笔刷书法标题、深绿横向笔刷与橙色划线、带水彩/彩铅层次的中心器物、五步编号卡片。适合流程与“一个核心串起数步”的叙事。需要时读 [彩绘流程图](references/painted-flow.md)。
2. **清爽学习卡** `study-cards`。近白底、圆润粗黑标题和气泡轮廓、四宫格开放式卡片、浅蓝黄绿粉的淡色笔刷、少量涂鸦与图标。适合四点方法或建议。需要时读 [清爽学习卡](references/study-cards.md)。
3. **简笔对照图** `simple-compare`。暖米底、轻细黑线火柴人/机器人、黄粉荧光笔标注、双栏对照与底部结论框；这是原有模式。需要时读 [简笔对照图](references/simple-compare.md)。

若用户指定模式或明确指向某张参考图，遵循其选择；**没有指定时一律用第一模式“彩绘流程图”**。插图未必需要流程或文字卡片：沿用所选模式的配色、字体和笔触，按主题自由构图，不要硬凑五步、四卡或双栏；也不要复制示例文案。

## 每次生成都先预检，再导出图像

1. **先写代码/配置，不直接截图。**核对用户要求的全部文案、数字、标点与信息关系，排除错别字、遗漏、占位文案和从参考图误抄的署名。对照选定模式的参考说明，检查颜色、字形、线条、纹理和布局；自由插图不强制套信息图模板。
2. **在 PNG 渲染前检查代码。**检查 JS 语法、JSON/SVG/HTML 结构及绘制逻辑；用画布尺寸、字体测量、元素坐标与安全边距推算文字、图标、器物是否越界或互相遮挡。SVG 模板可先用 `--svg-only` 生成并审查 SVG，再运行 `node scripts/preflight.mjs <源.svg>`；HTML/Canvas/WebGL 先审查 HTML/JS，再运行 `node scripts/preflight.mjs <源.html>`。修改过的独立 JS/MJS 还应运行 `node --check <文件>`。**发现问题先改源码，不得直接导出成品。**
3. **再渲染 PNG，并复查实图。**`render.mjs` / `render-page.mjs` 会自动做基本结构/脚本语法预检；截图前浏览器还会检查脚本异常、DOM 文字和 Canvas 画布是否超出视口。它们无法判断文案语义、风格契合度，也无法识别 Canvas/WebGL 内部每一笔的裁剪。必须实际查看 PNG，检查真实字体、文字/图像裁剪、遮挡、阅读顺序和风格；运行相应结果校验脚本，不合格则修改代码、重新预检和渲染。

- SVG 示例模板：`node scripts/render.mjs --list-modes` 查看名称；默认示例 `node scripts/render.mjs assets/example.json --out output/example-painted`。第二模式用 `assets/example-study.json`，第三模式用 `assets/example-classic.json`；JSON 或命令行 `--mode` 均可指定，命令行优先。它只依赖 Node 标准库，以 SVG 原语绘图，再经 Chromium/Edge 导出 PNG。
- HTML/CSS/Canvas/WebGL 路线：编写本地页面，用 `node scripts/render-page.mjs assets/example-canvas.html --width 900 --height 1200 --out output/example-canvas --wait-ready` 截图；异步绘制完成后由页面设置 `window.__HAND_DRAWN_READY__ = true`。WebGL 是否可用取决于浏览器和图形环境，不可用时选 Canvas/SVG 而非调用图像模型。此路线可按任一视觉模式创作，不限于示例页。
- 三个示例是**布局起点**，不应成为内容限制：第一模式脚本示例需要五步、第二模式需要四卡、第三模式需要双栏。其他步骤数、横幅比例或主题关系应调整代码布局，而不是填充无关内容凑数。
- SVG 输出用 `scripts/validate.mjs` 检查 SVG/PNG；HTML/Canvas/WebGL 输出用 `scripts/validate-png.mjs` 检查尺寸与非空画面，并人工核查源码没有借用外部图片。程序校验不能代替视觉检查。
- 交付 PNG 与相应的**可编辑源文件**（SVG 或 HTML/JS 等）。若缺少浏览器，可交付已生成的 SVG 并明确 PNG 未生成；HTML/WebGL 任务无浏览器时不能假称已渲染。用户指定其他画幅或排版时，以用户要求为准。
