<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/orcheng-modeler-lockup-dark-en.svg">
    <img src="docs/brand/orcheng-modeler-lockup-light-en.svg" width="460" alt="Orcheng Modeler — Cross-Platform BPMN 2.0 &amp; DMN 1.6 Desktop Modeler">
  </picture>
</p>

# Orcheng Modeler

**English** | [简体中文](./README.zh-CN.md)

[![Stars](https://img.shields.io/github/stars/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/stargazers)
[![Forks](https://img.shields.io/github/forks/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/network/members)
[![Contributors](https://img.shields.io/github/contributors/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/graphs/contributors)
[![Commit Activity](https://img.shields.io/github/commit-activity/m/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/commits)
[![Release](https://img.shields.io/github/v/release/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/releases)
[![Issues](https://img.shields.io/github/issues/anyilanxin/orcheng-modeler?style=flat-square&logo=github)](https://github.com/anyilanxin/orcheng-modeler/issues)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](./LICENSE)

Cross-platform desktop modeling application for **BPMN 2.0** and **DMN 1.6** — visual design, XML editing, model validation, multi-tab file management, and direct **Orcheng Engine** deployment via gRPC.

Built with **Tauri 2.0 + Rust + React 19 + Ant Design 6 + Vite 8 + TypeScript 6 + Zustand 5 + CodeMirror 6**. The modeling kernels are consumed as npm packages [`@orcheng/*`](https://www.npmjs.com/search?q=%40orcheng) (developed in [orcheng-bpm](https://github.com/anyilanxin/orcheng-bpm), latest release [v2026.12.30](https://github.com/anyilanxin/orcheng-bpm/releases/tag/v2026.12.30)).

---

## ✨ Features

- **BPMN 2.0 process modeling** — full visual diagram editing: properties panel, element create/append, compensation & event semantics, color picker, grid & minimap, floating kernel toolbar, horizontal / vertical layout switching
- **DMN 1.6 decision modeling** — DRD canvas, decision tables, literal & boxed expressions, drill-down Overview, direct editing, floating toolbar and properties panel
- **XML code view** — embedded CodeMirror 6 XML editor with syntax highlighting and live switching between diagram and XML
- **Model validation** — built-in `bpmnlint` / `dmnlint` checks with an interactive problems panel
- **Orcheng Engine gRPC integration** — test connection, inspect cluster topology, list element templates, deploy definitions, and deploy & start instances directly from the desktop app (`src-tauri/src/engine_grpc.rs`)
- **Element templates** — template chooser, custom icon renderer, and properties-panel integration
- **Multi-tab editing** — open and edit multiple `.bpmn` / `.dmn` models simultaneously with save current / save all
- **File association & single instance** — double-click `.bpmn` / `.dmn` files to open directly in the running window
- **Light & dark themes** — light / dark / follow system across chrome UI, Ant Design tokens, macOS native titlebar appearance, and diagram canvases
- **Trilingual UI** — Simplified Chinese / Traditional Chinese / English (`react-i18next` + `@orcheng/bpm-i18n`)
- **Cross-platform** — macOS (Intel / Apple Silicon) and Windows x64

---

## 📦 Download

Grab the installer for your platform from [GitHub Releases](https://github.com/anyilanxin/orcheng-modeler/releases):

| Platform | File |
| --- | --- |
| macOS (Apple Silicon) | `Orcheng Modeler_<version>_aarch64.dmg` |
| macOS (Intel) | `Orcheng Modeler_<version>_x64.dmg` |
| Windows x64 | `Orcheng Modeler_<version>_x64-setup.exe` |

- **Windows**: installers are unsigned; if SmartScreen appears, click **More info → Run anyway**.
- **macOS**: if "cannot verify the developer" appears, open **System Settings → Privacy & Security → Open Anyway**.

---

## 🛠️ Local Development

### Prerequisites

1. **Node.js >= 20** (LTS) — [nodejs.org](https://nodejs.org/)
2. **pnpm 10+** — `npm install -g pnpm`
3. **Rust 1.90+** (required by Tauri 2) — [rust-lang.org](https://www.rust-lang.org/tools/install)
   - Current locked Tauri crates (`tauri 2.12.5`, `tauri-plugin-dialog 2.8.4`, `tauri-plugin-fs 2.7.1`) are paired with their JS counterparts to build cleanly on **Rust 1.90** (`dialog 2.9+` / `fs 2.8+` require Rust `1.94`).

### Run & Build

```bash
pnpm install            # install dependencies
pnpm tauri dev          # dev mode (Vite @ localhost:1420 + desktop window)
pnpm dev                # frontend only in browser (no Tauri APIs)

npx tsc --noEmit        # type check (TypeScript 6)
pnpm build              # DI inject check + frontend production build (commit gate)
pnpm build:dmg          # macOS dmg (current architecture)
pnpm build:dmg-arm      # Apple Silicon dmg
pnpm build:dmg-intel    # Intel dmg
pnpm build:exe-xwin     # Windows NSIS installer (cross-compiled on macOS via cargo-xwin)
pnpm build:exe          # Windows NSIS installer (native Windows MSVC)
```

Installers land in `src-tauri/target/<target>/release/bundle/` (`dmg` / `nsis`). See [docs/build-guide.md](./docs/build-guide.md) for cross-platform packaging details.

---

## 🧩 Core `@orcheng/*` Dependencies

| Package | Version | Role |
| --- | --- | --- |
| `@orcheng/bpmn-js` | `2026.12.12` | BPMN 2.0 modeler / viewer core |
| `@orcheng/bpmn-js-properties-panel` | `2026.12.4` | BPMN properties panel |
| `@orcheng/bpmn-js-element-templates` | `2026.12.4` | BPMN element templates |
| `@orcheng/bpmn-js-behaviors` | `2026.12.3` | Orcheng extension behaviors |
| `@orcheng/bpmn-js-toolbar` | `2026.12.3` | Floating BPMN canvas toolbar |
| `@orcheng/dmn-js` | `2026.12.5` | DMN 1.6 DRD & decision-table modeler |
| `@orcheng/dmn-js-properties-panel` | `2026.12.5` | DMN properties panel |
| `@orcheng/dmn-js-toolbar` | `2026.12.4` | Floating DMN canvas toolbar |
| `@orcheng/properties-panel` | `2026.12.4` | Shared Preact properties-panel foundation |
| `@orcheng/element-template-chooser` | `2026.12.4` | Template picker menu integration |
| `@orcheng/element-template-icon-renderer` | `2026.12.3` | Custom template icon renderer |
| `@orcheng/linting` | `2026.12.3` | BPMN linting core & canvas integration |
| `@orcheng/bpm-i18n` | `2026.12.4` | Trilingual BPMN / DMN dictionaries |

---

## 📂 Project Structure

```text
orcheng-modeler/
├── src/
│   ├── components/      # modeler host components (BpmnModeler / DmnModeler / CodeEditor)
│   │   └── modeler/     # app chrome (TitleBar / StatusBar / ProblemsPanel / VersionPopover)
│   ├── layouts/         # outer layout & OS file-open handling (ModelerLayout)
│   ├── i18n/            # react-i18next setup & dictionaries (zh-CN / zh-TW / en)
│   ├── stores/          # Zustand stores (tabs / theme / panelLayout / lintIssues)
│   ├── theme/           # Ant Design 6 light/dark theme tokens & CssVarsBridge
│   ├── services/        # file open/save (Tauri fs / dialog)
│   ├── styles/          # chrome styles & kernel canvas dark-mode overrides
│   ├── views/           # pages (HomeView / DesignerView)
│   ├── App.tsx          # root component
│   └── main.tsx         # entry file
├── src-tauri/           # Rust shell
│   ├── src/             # main.rs / lib.rs / engine_grpc.rs (gateway gRPC client)
│   ├── proto/           # deployment, process instance & cluster manage .proto contracts
│   ├── capabilities/    # Tauri 2 permission definitions
│   └── icons/           # desktop app & .bpmn / .dmn file-type icons
├── docs/
│   ├── brand/           # Official Orcheng squircle-O logo marks and lockups (light/dark, EN/ZH)
│   └── build-guide.md   # Cross-platform packaging guide
├── scripts/             # Build checks (check-di-inject.mjs)
└── package.json         # Project config (`version` is the single source of app version)
```

> This repository hosts the desktop shell only: canvas behavior, rendering, modeling APIs, and spec semantics are developed in [orcheng-bpm](https://github.com/anyilanxin/orcheng-bpm), published to npm, and consumed here via dependency upgrades.

---

## 🌐 Orcheng Ecosystem

- **Orcheng Engine** — [anyilanxin/orcheng](https://github.com/anyilanxin/orcheng): distributed BPMN 2.0 process orchestration engine
- **Orcheng BPM** — [anyilanxin/orcheng-bpm](https://github.com/anyilanxin/orcheng-bpm): web BPMN 2.0, DMN 1.6, dynamic form, and element template modeling toolchain (`@orcheng/*` on npm)

---

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=anyilanxin/orcheng-modeler&type=Date)](https://star-history.com/#anyilanxin/orcheng-modeler&Date)

---

## 📄 License

Released under the [Apache License 2.0](./LICENSE):

- Full license text in [LICENSE](./LICENSE); copyright and attribution in [NOTICE](./NOTICE) (`Copyright © 2026 Xuanhong Zhou (Anyilanxin, anyilanxin@aliyun.com)`).
- All source files carry an Apache-2.0 header aligned with [orcheng](https://github.com/anyilanxin/orcheng).

### License Compliance Feedback

This repository makes good-faith efforts to comply with every upstream open-source license (the modeling kernels ship from npm `@orcheng/*`, whose own licenses are carried by each package). If you find a license violation, an attribution error, or any other compliance issue, please report it via:

1. A [GitHub Issue](https://github.com/anyilanxin/orcheng-modeler/issues/new)
2. Email to `anyilanxin@aliyun.com`

We commit to reviewing every report promptly and, once confirmed, fixing it within a reasonable timeframe and publishing the outcome on the issue.
