# Orcheng Modeler

**简体中文** | [English](#english)

跨平台桌面端 BPMN 2.0 / DMN 1.6 建模工具：业务流程图与决策表的可视化设计、模型校验与文件管理。

基于 **Tauri 2.0 + React 19 + Ant Design 6** 构建，建模器内核来自 npm 包 [`@orcheng/*`](https://www.npmjs.com/search?q=%40orcheng)（开发仓：[kunpeng-bpm](https://github.com/anyilanxin/kunpeng-bpm)）。

---

## ✨ 功能特性

- **BPMN 2.0 流程建模** —— 可视化流程图编辑：属性面板、元素创建与追加、颜色选择、网格与缩略图、内核工具栏
- **DMN 1.6 决策表建模** —— 决策表可视化编辑与下钻 Overview
- **模型校验** —— 内置 bpmnlint / dmnlint 规则校验，问题面板定位展示
- **表达式支持** —— 内置表达式语言、编辑器（语法高亮 / 校验 / 内置函数）
- **流程变量辅助** —— 流程变量解析与提取
- **多标签页** —— 同时编辑多个模型，单页保存 / 全部保存
- **文件关联** —— 双击 `.bpmn` / `.dmn` 文件直接打开编辑
- **亮暗主题** —— 浅色 / 深色 / 跟随系统，画布与界面全量适配
- **三语界面** —— 简体中文 / 繁體中文 / English
- **跨平台** —— macOS（Intel / Apple Silicon）、Windows

---

## 📦 下载安装

前往 [Releases](https://github.com/anyilanxin/orcheng-modeler/releases) 下载对应平台安装包：

| 平台 | 文件 |
|------|------|
| macOS（Apple Silicon） | `Orcheng Modeler_<版本>_aarch64.dmg` |
| macOS（Intel） | `Orcheng Modeler_<版本>_x64.dmg` |
| Windows x64 | `Orcheng Modeler_<版本>_x64-setup.exe` |

- **Windows**：安装包未做代码签名，首次运行如遇 SmartScreen 提示，点击「更多信息 → 仍要运行」即可
- **macOS**：首次打开如提示「无法验证开发者」，请前往 系统设置 → 隐私与安全性 → 点击「仍要打开」

---

## 🛠️ 本地开发

### 环境准备

1. **Node.js**（LTS 版本）—— [nodejs.org](https://nodejs.org/)，`node -v` 验证
2. **Rust**（Tauri 构建依赖）—— [rust-lang.org](https://www.rust-lang.org/tools/install)，`rustc --version` 验证
3. **pnpm** —— `npm install -g pnpm`

### 启动

```bash
pnpm install        # 安装依赖
pnpm tauri dev      # 开发模式（vite @ localhost:1420 + 桌面窗口）
pnpm dev            # 仅前端（浏览器，无 Tauri API）
```

### 常用命令

```bash
pnpm build              # 前端构建验证（提交门禁）
npx tsc --noEmit        # 类型检查
pnpm build:dmg          # macOS dmg（当前架构）
pnpm build:dmg-arm      # Apple Silicon dmg
pnpm build:dmg-intel    # Intel dmg
pnpm build:exe-xwin     # Windows NSIS 安装包（macOS 交叉编译）
pnpm build:exe          # Windows NSIS 安装包（Windows 本机 MSVC）
```

安装包产物位于 `src-tauri/target/<target>/release/bundle/`（dmg / nsis 子目录）。

---

## 📂 项目结构

```
orcheng-modeler/
├── src/
│   ├── components/      # 建模器宿主组件（BpmnModeler / DmnModeler / CodeEditor）
│   │   └── modeler/     # 应用 chrome（TitleBar / StatusBar / ProblemsPanel / VersionPopover）
│   ├── layouts/         # 外层布局（ModelerLayout）
│   ├── i18n/            # react-i18next 初始化与词典（zh-CN / zh-TW / en）
│   ├── stores/          # 状态管理（zustand：tabs / theme / panelLayout / lintIssues）
│   ├── theme/           # Ant Design 明暗主题配置
│   ├── services/        # 文件打开 / 保存（Tauri fs / dialog）
│   ├── styles/          # chrome 样式与内核画布明暗覆盖
│   ├── views/           # 页面（HomeView / DesignerView）
│   ├── App.tsx          # 根组件
│   └── main.tsx         # 入口文件
├── src-tauri/           # Rust 壳（main.rs / lib.rs、权限、打包配置、图标）
└── package.json         # 项目配置（version 字段为应用版本唯一来源）
```

> 本仓只做宿主层：画布行为、渲染、建模 API、规范语义等在内核仓 [kunpeng-bpm](https://github.com/anyilanxin/kunpeng-bpm) 开发并发版，本仓跟随升级依赖。

---

## 📄 License

本项目基于 [Apache License 2.0](./LICENSE) 开源：

- 完整协议文本见 [LICENSE](./LICENSE)，版权与署名信息见 [NOTICE](./NOTICE)；
- 源码文件头部均带 Apache-2.0 协议头（格式与 [kunpeng-engine](https://github.com/anyilanxin/kunpeng-engine) 对齐）。

### 协议合规反馈

本仓库在合规上尽力完整遵循各上游依赖的开源协议（建模器内核来自 npm 包 `@orcheng/*`，其自身协议义务由对应包承载）。如发现协议违反、版权署名错误或其他合规问题，请通过以下方式反馈：

1. 提交 [GitHub Issue](https://github.com/anyilanxin/orcheng-modeler/issues/new)
2. 邮件 anyilanxin@aliyun.com

我们承诺及时核实每一份报告，确认后在合理时间内修复（补署名、修正协议标注或移除代码），并在 issue 上公布结果。

---

## English

Cross-platform desktop modeling tool for BPMN 2.0 / DMN 1.6: visual design, model validation and file management for business process diagrams and decision tables.

Built with **Tauri 2.0 + React 19 + Ant Design 6**; the modeling kernel ships as npm packages [`@orcheng/*`](https://www.npmjs.com/search?q=%40orcheng) (development repo: [kunpeng-bpm](https://github.com/anyilanxin/kunpeng-bpm)).

[简体中文](#orcheng-modeler) | **English**

### ✨ Features

- **BPMN 2.0 process modeling** — visual diagram editing: properties panel, create/append elements, color picker, grid & minimap, kernel toolbar
- **DMN 1.6 decision table modeling** — visual decision table editing with drill-down Overview
- **Model validation** — built-in bpmnlint / dmnlint rule checks with a problems panel
- **Expressions** — built-in expression language and editor (syntax highlighting / validation / built-in functions)
- **Process variable helpers** — variable resolution and extraction
- **Multi-tab editing** — edit multiple models at once; save current / save all
- **File association** — double-click `.bpmn` / `.dmn` files to open them directly
- **Light & dark themes** — light / dark / follow system, fully adapted UI and canvas
- **UI languages** — Simplified Chinese / Traditional Chinese / English
- **Cross-platform** — macOS (Intel / Apple Silicon), Windows

### 📦 Download

Grab the installer for your platform from [Releases](https://github.com/anyilanxin/orcheng-modeler/releases):

| Platform | File |
|----------|------|
| macOS (Apple Silicon) | `Orcheng Modeler_<version>_aarch64.dmg` |
| macOS (Intel) | `Orcheng Modeler_<version>_x64.dmg` |
| Windows x64 | `Orcheng Modeler_<version>_x64-setup.exe` |

- **Windows**: installers are unsigned; if SmartScreen appears, click "More info → Run anyway"
- **macOS**: if "cannot verify the developer" appears, go to System Settings → Privacy & Security → "Open Anyway"

### 🛠️ Local Development

**Prerequisites**: [Node.js](https://nodejs.org/) (LTS), [Rust](https://www.rust-lang.org/tools/install), [pnpm](https://pnpm.io/)

```bash
pnpm install        # install dependencies
pnpm tauri dev      # dev mode (vite @ localhost:1420 + desktop window)
pnpm build          # frontend build (commit gate)
npx tsc --noEmit    # type check
pnpm build:dmg          # macOS dmg (current architecture)
pnpm build:dmg-arm      # Apple Silicon dmg
pnpm build:dmg-intel    # Intel dmg
pnpm build:exe-xwin     # Windows NSIS installer (cross-compiled on macOS)
pnpm build:exe          # Windows NSIS installer (native MSVC)
```

Installers land in `src-tauri/target/<target>/release/bundle/` (`dmg` / `nsis` subdirectories).

> This repo hosts the shell only: canvas behavior, rendering, modeling APIs and spec semantics are developed in the kernel repo [kunpeng-bpm](https://github.com/anyilanxin/kunpeng-bpm), published to npm, and followed here via dependency upgrades.

### 📄 License

Released under the [Apache License 2.0](./LICENSE) (see also [NOTICE](./NOTICE)). All source files carry an Apache-2.0 header.

For license compliance feedback (attribution errors, violations, etc.): open a [GitHub Issue](https://github.com/anyilanxin/orcheng-modeler/issues/new) or email anyilanxin@aliyun.com.
