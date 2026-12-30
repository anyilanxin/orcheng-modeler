<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/orcheng-modeler-lockup-dark-zh.svg">
    <img src="docs/brand/orcheng-modeler-lockup-light-zh.svg" width="460" alt="Orcheng Modeler — 跨平台 BPMN 2.0 / DMN 1.6 桌面端建模工具">
  </picture>
</p>

# Orcheng Modeler

[English](./README.md) | **简体中文**

[![Stars](https://img.shields.io/github/stars/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/stargazers)
[![Forks](https://img.shields.io/github/forks/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/network/members)
[![Contributors](https://img.shields.io/github/contributors/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/graphs/contributors)
[![Commit Activity](https://img.shields.io/github/commit-activity/m/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/commits)
[![Release](https://img.shields.io/github/v/release/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/releases)
[![Issues](https://img.shields.io/github/issues/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/issues)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](./LICENSE)

跨平台桌面端 **BPMN 2.0 / DMN 1.6** 建模工具：可视化设计、XML 编辑、模型校验、多标签页文件管理，以及通过 gRPC 直连 **Orcheng 编排引擎** 部署与发起实例。

基于 **Tauri 2.0 + Rust + React 19 + Ant Design 6 + Vite 8 + TypeScript 6 + Zustand 5 + CodeMirror 6** 构建；建模器内核以 npm 包 [`@orcheng/*`](https://www.npmjs.com/search?q=%40orcheng) 引入（开发仓：[orcheng-bpm](https://github.com/anyilanxin/orcheng-bpm)，最新 Release：[v2026.12.30](https://github.com/anyilanxin/orcheng-bpm/releases/tag/v2026.12.30)）。

---

## ✨ 功能特性

- **BPMN 2.0 流程建模** —— 完整可视化编辑：属性面板、元素创建与追加、补偿与事件语义、颜色选择、网格与缩略图、悬浮内核工具栏、水平 / 垂直布局切换
- **DMN 1.6 决策建模** —— DRD 决策需求图画布、决策表、字面 / Boxed 表达式、下钻 Overview、双击直编、悬浮工具栏与属性面板
- **XML 源码视图** —— 内嵌 CodeMirror 6 XML 编辑器，支持语法高亮与图形 / XML 实时切换
- **模型校验** —— 内置 `bpmnlint` / `dmnlint` 规则校验，问题面板定位展示
- **Orcheng 引擎 gRPC 直连** —— 内置集群连通测试、拓扑查看、模板列表拉取、模型部署、部署并发起实例能力（`src-tauri/src/engine_grpc.rs`）
- **元素模板支持** —— 模板选择器、自定义图标渲染与属性面板联动
- **多标签页编辑** —— 同时编辑多个 `.bpmn` / `.dmn` 模型，支持单页保存 / 全部保存
- **文件关联与单例窗口** —— 双击 `.bpmn` / `.dmn` 文件直接转发到当前实例打开
- **亮暗双主题** —— 浅色 / 深色 / 跟随系统，同步适配界面 UI、Ant Design 令牌、macOS 原生标题栏外观与画布
- **三语界面** —— 简体中文 / 繁體中文 / English（`react-i18next` + `@orcheng/bpm-i18n`）
- **跨平台分发** —— macOS（Intel / Apple Silicon）、Windows x64

---

## 📦 下载安装

前往 [GitHub Releases](https://github.com/anyilanxin/orcheng-modeler/releases) 下载对应平台安装包：

| 平台 | 文件 |
| --- | --- |
| macOS（Apple Silicon） | `Orcheng Modeler_<版本>_aarch64.dmg` |
| macOS（Intel） | `Orcheng Modeler_<版本>_x64.dmg` |
| Windows x64 | `Orcheng Modeler_<版本>_x64-setup.exe` |

- **Windows**：安装包未做代码签名，首次运行如遇 SmartScreen 提示，点击「更多信息 → 仍要运行」即可。
- **macOS**：首次打开如提示「无法验证开发者」，请前往 **系统设置 → 隐私与安全性 → 仍要打开**。

---

## 🛠️ 本地开发

### 环境准备

1. **Node.js >= 20**（LTS）—— [nodejs.org](https://nodejs.org/)
2. **pnpm 10+** —— `npm install -g pnpm`
3. **Rust 1.90+**（Tauri 2 构建依赖）—— [rust-lang.org](https://www.rust-lang.org/tools/install)
   - 当前锁定的 Tauri crate（`tauri 2.12.5`、`tauri-plugin-dialog 2.8.4`、`tauri-plugin-fs 2.7.1`）已与 JS 包严格对齐，可在 **Rust 1.90** 下直接构建（`dialog 2.9+` / `fs 2.8+` 要求 Rust `1.94`）。

### 启动与构建

```bash
pnpm install            # 安装依赖
pnpm tauri dev          # 开发模式（Vite @ localhost:1420 + 桌面窗口）
pnpm dev                # 仅前端（浏览器，无 Tauri API）

npx tsc --noEmit        # 类型检查（TypeScript 6）
pnpm build              # DI 注入检查 + 前端生产构建（提交门禁）
pnpm build:dmg          # macOS dmg（当前架构）
pnpm build:dmg-arm      # Apple Silicon dmg
pnpm build:dmg-intel    # Intel dmg
pnpm build:exe-xwin     # Windows NSIS 安装包（macOS 经 cargo-xwin 交叉编译）
pnpm build:exe          # Windows NSIS 安装包（Windows 本机 MSVC）
```

安装包产物位于 `src-tauri/target/<target>/release/bundle/`（`dmg` / `nsis` 子目录）。跨平台打包详述见 [docs/build-guide.md](./docs/build-guide.md)。

---

## 🧩 核心 `@orcheng/*` 依赖

| 包名 | 版本 | 用途 |
| --- | --- | --- |
| `@orcheng/bpmn-js` | `2026.12.12` | BPMN 2.0 建模器 / 查看器内核 |
| `@orcheng/bpmn-js-properties-panel` | `2026.12.4` | BPMN 属性面板 |
| `@orcheng/bpmn-js-element-templates` | `2026.12.4` | BPMN 元素模板 |
| `@orcheng/bpmn-js-behaviors` | `2026.12.3` | Orcheng 扩展行为集 |
| `@orcheng/bpmn-js-toolbar` | `2026.12.3` | 悬浮 BPMN 画布工具栏 |
| `@orcheng/dmn-js` | `2026.12.5` | DMN 1.6 DRD 与决策表建模器 |
| `@orcheng/dmn-js-properties-panel` | `2026.12.5` | DMN 属性面板 |
| `@orcheng/dmn-js-toolbar` | `2026.12.4` | 悬浮 DMN 画布工具栏 |
| `@orcheng/properties-panel` | `2026.12.4` | 共享 Preact 属性面板基座 |
| `@orcheng/element-template-chooser` | `2026.12.4` | 模板选择器菜单集成 |
| `@orcheng/element-template-icon-renderer` | `2026.12.3` | 自定义模板图标渲染器 |
| `@orcheng/linting` | `2026.12.3` | BPMN 校验核心与画布集成 |
| `@orcheng/bpm-i18n` | `2026.12.4` | 三语 BPMN / DMN 国际化词典 |

---

## 📂 项目结构

```text
orcheng-modeler/
├── src/
│   ├── components/      # 建模器宿主组件（BpmnModeler / DmnModeler / CodeEditor）
│   │   └── modeler/     # 应用 chrome（TitleBar / StatusBar / ProblemsPanel / VersionPopover）
│   ├── layouts/         # 外层布局与系统文件打开恢复（ModelerLayout）
│   ├── i18n/            # react-i18next 初始化与词典（zh-CN / zh-TW / en）
│   ├── stores/          # Zustand 状态管理（tabs / theme / panelLayout / lintIssues）
│   ├── theme/           # Ant Design 6 明暗主题令牌与 CssVarsBridge
│   ├── services/        # 文件打开 / 保存（Tauri fs / dialog）
│   ├── styles/          # chrome 样式与内核画布暗色覆盖
│   ├── views/           # 页面（HomeView / DesignerView）
│   ├── App.tsx          # 根组件
│   └── main.tsx         # 入口文件
├── src-tauri/           # Rust 桌面壳
│   ├── src/             # main.rs / lib.rs / engine_grpc.rs（网关 gRPC 客户端）
│   ├── proto/           # 部署、流程实例与集群管理 .proto 契约
│   ├── capabilities/    # Tauri 2 权限声明
│   └── icons/           # 应用图标与 .bpmn / .dmn 文件类型图标
├── docs/
│   ├── brand/           # 官方 Orcheng 方弧 O Logo 单形与锁版资产（明暗×中英）
│   └── build-guide.md   # 跨平台打包指南
├── scripts/             # 构建检查脚本（check-di-inject.mjs）
└── package.json         # 项目配置（version 字段为应用版本唯一来源）
```

> 本仓只做宿主层：画布行为、渲染、建模 API 与规范语义均在内核仓 [orcheng-bpm](https://github.com/anyilanxin/orcheng-bpm) 开发并发版至 npm，本仓跟随升级依赖。

---

## 🌐 Orcheng 生态

- **Orcheng 编排引擎** —— [anyilanxin/orcheng](https://github.com/anyilanxin/orcheng)：分布式 BPMN 2.0 流程编排引擎
- **Orcheng BPM** —— [anyilanxin/orcheng-bpm](https://github.com/anyilanxin/orcheng-bpm)：Web 端 BPMN 2.0、DMN 1.6、动态表单与元素模板建模工具链（npm `@orcheng/*`）

---

## Star 趋势

[![Star History Chart](https://api.star-history.com/svg?repos=anyilanxin/orcheng-modeler&type=Date)](https://star-history.com/#anyilanxin/orcheng-modeler&Date)

---

## 📄 许可证

本项目基于 [Apache License 2.0](./LICENSE) 开源：

- 完整协议文本见 [LICENSE](./LICENSE)，版权与署名信息见 [NOTICE](./NOTICE)（`Copyright © 2026 Xuanhong Zhou (Anyilanxin, anyilanxin@aliyun.com)`）。
- 源码文件头部均带 Apache-2.0 协议头（格式与 [orcheng](https://github.com/anyilanxin/orcheng) 对齐）。

### 协议合规反馈

本项目尽力完整遵循各上游依赖的开源协议（建模器内核来自 npm 包 `@orcheng/*`，其自身协议义务由对应包承载）。如发现协议违反、版权署名错误或其他合规问题，请通过以下方式反馈：

1. 提交 [GitHub Issue](https://github.com/anyilanxin/orcheng-modeler/issues/new)
2. 邮件至 `anyilanxin@aliyun.com`

我们承诺及时核实每一份报告，确认后在合理时间内修复，并在 Issue 上公布处理结果。
