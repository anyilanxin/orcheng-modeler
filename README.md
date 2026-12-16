# Orcheng Modeler

**English** | [简体中文](./README.zh-CN.md)

Cross-platform desktop modeling tool for BPMN 2.0 / DMN 1.6: visual design, model validation and file management for business process diagrams and decision tables.

Built with **Tauri 2.0 + React 19 + Ant Design 6**; the modeling kernel ships as npm packages [`@orcheng/*`](https://www.npmjs.com/search?q=%40orcheng) (development repo: [kunpeng-bpm](https://github.com/anyilanxin/kunpeng-bpm)).

---

## ✨ Features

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

---

## 📦 Download

Grab the installer for your platform from [Releases](https://github.com/anyilanxin/orcheng-modeler/releases):

| Platform | File |
|----------|------|
| macOS (Apple Silicon) | `Orcheng Modeler_<version>_aarch64.dmg` |
| macOS (Intel) | `Orcheng Modeler_<version>_x64.dmg` |
| Windows x64 | `Orcheng Modeler_<version>_x64-setup.exe` |

- **Windows**: installers are unsigned; if SmartScreen appears, click "More info → Run anyway"
- **macOS**: if "cannot verify the developer" appears, go to System Settings → Privacy & Security → "Open Anyway"

---

## 🛠️ Local Development

### Prerequisites

1. **Node.js** (LTS) — [nodejs.org](https://nodejs.org/), verify with `node -v`
2. **Rust** (required by Tauri) — [rust-lang.org](https://www.rust-lang.org/tools/install), verify with `rustc --version`
3. **pnpm** — `npm install -g pnpm`

### Run

```bash
pnpm install        # install dependencies
pnpm tauri dev      # dev mode (vite @ localhost:1420 + desktop window)
pnpm dev            # frontend only in the browser (no Tauri APIs)
```

### Commands

```bash
pnpm build              # frontend build (commit gate)
npx tsc --noEmit        # type check
pnpm build:dmg          # macOS dmg (current architecture)
pnpm build:dmg-arm      # Apple Silicon dmg
pnpm build:dmg-intel    # Intel dmg
pnpm build:exe-xwin     # Windows NSIS installer (cross-compiled on macOS)
pnpm build:exe          # Windows NSIS installer (native MSVC)
```

Installers land in `src-tauri/target/<target>/release/bundle/` (`dmg` / `nsis` subdirectories).

---

## 📂 Project Structure

```
orcheng-modeler/
├── src/
│   ├── components/      # modeler host components (BpmnModeler / DmnModeler / CodeEditor)
│   │   └── modeler/     # app chrome (TitleBar / StatusBar / ProblemsPanel / VersionPopover)
│   ├── layouts/         # outer layout (ModelerLayout)
│   ├── i18n/            # react-i18next setup & dictionaries (zh-CN / zh-TW / en)
│   ├── stores/          # state management (zustand: tabs / theme / panelLayout / lintIssues)
│   ├── theme/           # Ant Design light/dark theme tokens
│   ├── services/        # file open/save (Tauri fs / dialog)
│   ├── styles/          # chrome styles & kernel canvas theme overrides
│   ├── views/           # pages (HomeView / DesignerView)
│   ├── App.tsx          # root component
│   └── main.tsx         # entry file
├── src-tauri/           # Rust shell (main.rs / lib.rs, capabilities, bundling, icons)
└── package.json         # project config (version field is the single source of the app version)
```

> This repo hosts the shell only: canvas behavior, rendering, modeling APIs and spec semantics are developed in the kernel repo [kunpeng-bpm](https://github.com/anyilanxin/kunpeng-bpm), published to npm, and followed here via dependency upgrades.

---

## 📄 License

Released under the [Apache License 2.0](./LICENSE):

- Full license text in [LICENSE](./LICENSE); copyright and attribution in [NOTICE](./NOTICE);
- All source files carry an Apache-2.0 header (formatted to align with [kunpeng-engine](https://github.com/anyilanxin/kunpeng-engine)).

### License Compliance Feedback

This repository tries its best to fully comply with the open-source licenses of all upstream dependencies (the modeling kernel comes from the npm packages `@orcheng/*`, whose own license obligations are carried by those packages). If you find a license violation, an attribution error, or any other compliance issue, please report it via:

1. A [GitHub Issue](https://github.com/anyilanxin/orcheng-modeler/issues/new)
2. Email to anyilanxin@aliyun.com

We commit to reviewing every report promptly; once confirmed, we will fix it (add attribution, correct license annotations, or remove the code) within a reasonable time and publish the outcome on the issue.
