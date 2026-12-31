# Nano Code2Video Skill

本技能来自 [NVlabs/nanolize](https://github.com/NVlabs/nanolize) 项目，源目录为项目内的相对路径 `nano-code2video/skill`。

## 目录结构

- `SKILL.md` — 技能主文件
- `references/` — 各渲染栈参考指南（Python 2D、moderngl、Blender、Three.js、C++、音频）
- `assets/` — 渲染辅助脚本（`capture.cjs`）

## 使用方式

将本目录整体放入 agent 的 `skills/` 目录即可独立使用，不依赖原项目中的其他文件。运行时需按所选渲染栈安装下列软件和依赖库。

## 需要安装的软件和依赖库

### 通用依赖（所有渲染栈都需要）

| 软件/库 | 用途 |
|---|---|
| Bash | 执行 `render.sh`（使用 `set -euo pipefail` 等 bash 语法） |
| ffmpeg / ffprobe | 视频编码（需含 `libx264`、`aac` 编码器）与最终 QA 检查 |
| Python 3 | 音频合成及多数渲染栈的主脚本 |
| numpy、scipy | 程序化音频合成（`scipy.io.wavfile`、`scipy.signal`），Three.js 栈的音频也依赖 |
| Unix 工具（`sed`、`cp`、`mktemp`、`which` 等） | 技能工作流使用 `/tmp` 临时目录和 shell 命令 |

> Windows 注意：`render.sh` 为 bash 脚本且工作流依赖 `/tmp`、`which` 等 Unix 环境，建议在 WSL 或 Git Bash 中运行。

### 按渲染栈的额外依赖（按需安装，只装所选栈）

| 渲染栈 | 需要安装 |
|---|---|
| Python 2D | `numpy`、`Pillow`（PIL），可选 `pycairo`；替代方案 Matplotlib 或 Manim；系统字体（参考示例使用 DejaVu Sans Bold，Windows 下需改为本地字体路径） |
| moderngl / OpenGL | `moderngl`、`numpy`；支持 OpenGL 3.3+ 的 GPU 及驱动（headless 独立上下文） |
| Blender | Blender（自带 `bpy`，通过 `blender -b` 命令行渲染） |
| Three.js / 浏览器 | Node.js；npm 包 `three`、`playwright-core`（装在环境中，禁止 vendoring 进项目）；Chromium / Google Chrome / Edge 任一浏览器（在 PATH 中，否则用 Playwright 自带浏览器）；建议支持 Vulkan 的 GPU（ANGLE Vulkan 加速） |
| 纯 C++17 | 支持 C++17 的编译器（`g++` / GCC 或 Clang） |
| 程序化音频 | `numpy`、`scipy`（C++ 栈的音频在 `render.cpp` 内合成，无需 Python） |

### 快速安装示例

```bash
# 通用 + 音频
pip install numpy scipy

# Python 2D 栈
pip install pillow

# moderngl 栈
pip install moderngl

# Three.js 栈（装在渲染环境中，勿提交 node_modules 到交付仓库；
# 若全局安装需设置 NODE_PATH 使 require 可解析）
npm install three playwright-core
```

ffmpeg、Blender、Node.js、g++ 请通过系统包管理器或官网安装（如 `apt install ffmpeg blender g++`、Windows 下 `winget install Gyan.FFmpeg BlenderFoundation.Blender OpenJS.NodeJS`）。