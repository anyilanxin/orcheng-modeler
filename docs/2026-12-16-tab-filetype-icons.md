# 内容 tab 与标题栏菜单图标：换成文件类型图标

- 日期：2026-12-16
- 状态：已完成（评审门 2026-12-16 由用户通过，选定「tab + 标题栏菜单」范围）

## 1. 是什么 / 为什么

内容 tab、标题栏「＋新建」下拉、「更多 → 打开模型」列表此前使用一对单色内联 SVG（BPMN 齿轮 / DMN 表格，`currentColor`）。2026-12-15 rebrand（`ebad8b1`）已产出与系统 `.bpmn` / `.dmn` 文件同源的全彩文件类型图标（`src-tauri/icons/filetype/*.svg`：文档纸 + 中心符号 + Orcheng 角标）——应用内的文档标识应与桌面文件图标一致，建立「Finder 里的文件 ↔ 应用里的 tab」视觉连续性。

**归属判定**：宿主层 UI（标题栏 / 资产），本仓修改，不涉内核。

## 2. 方案（评审门结论）

用户在三个范围候选中选定 **「tab + 标题栏菜单」**：

- 内容 tab、＋新建下拉、更多菜单列表三处一起换（同一套常量，视觉统一）；
- 首页两张卡片保持单色线性图标（卡片是动作入口，26px 单色与 AntD 体系更搭），不在本件范围。

技术要点：

- 拷贝 `src-tauri/icons/filetype/{bpmn,dmn}.svg` → `src/assets/filetype/`（UI 资产不跨目录引用打包目录）；
- 以 Vite 默认行为按 **URL** 引入（`import x from '*.svg'` → string），`<img>` 渲染——**不可内联**：两个 svg 的渐变 id 相同（`gDoc`/`gFold`/`gApp`），多实例内联会互相串用渐变；
- `vite-env.d.ts` 补 `declare module '*.svg'`（`vite/client` 引用被注释，无现成声明）；
- tab 图标 14px（原 `.dt-icon svg` 规则尺寸），菜单项 16px。

## 3. 改动清单

| 文件 | 改动 |
|------|------|
| `src/assets/filetype/{bpmn,dmn}.svg` | 新增（拷贝自 src-tauri/icons/filetype，图标资产免协议头） |
| `src/vite-env.d.ts` | 补 `*.svg` 模块声明（默认导出 string URL） |
| `src/components/modeler/TitleBar.tsx` | 删 `BPMN_ICON` / `DMN_ICON` 常量；新增 `FileTypeIcon` 组件；`iconLabel` 改收 `ReactNode`（字符串仍走内联 SVG 通道，主题图标不受影响）；三处调用点替换 |
| `src/styles/ui.css` | `.dt-icon svg` → `.dt-icon img` |

## 4. 验收标准

1. `pnpm build` 通过（门禁）；
2. 内容 tab 显示 14px 全彩文件图标（BPMN 蓝齿轮文档 / DMN 表格文档）；
3. ＋新建下拉、更多 → 打开模型列表显示 16px 同款文件图标；
4. 亮 / 暗双主题下图标清晰无异常（固定色资产，不随主题翻转）；
5. 主题菜单图标（单色内联 SVG 通道）不受影响。

## 5. 执行记录

- 2026-12-16：评审门通过（范围「tab + 标题栏菜单」）；实施 + 验证完成。

### 验证证据

- 门禁：`npx tsc --noEmit` 通过；`pnpm build` 通过（✓ built in 2.22s）；
- 浏览器实测（`pnpm dev` @1420，2026-12-16）：
  - 暗色主题：tab 14px 文件图标、「＋新建」下拉两项 16px 文件图标、「更多 → 已打开的模型」列表文件图标均正常；保存/关闭菜单项单色图标通道不受影响；
  - 亮色主题（切换后）：同组验证全部正常；
  - DOM 检查：两个 svg < 4KB 被 Vite 内联为 data URL（`assetsInlineLimit` 默认行为），`img.complete && naturalWidth > 0` 加载成功；
  - 新建 BPMN 经下拉派发点击正常建 tab 并路由 `/designer/bpmn`。

## 6. 终态：已回退（2026-12-16）

用户实测后裁决：**文件图标观感不佳，回退为原单色齿轮/表格图标**（原指令「还是换成原来的吧」）。本件代码全量回退（`TitleBar.tsx` / `ui.css` / `vite-env.d.ts` / `src/assets/filetype/`），本文档保留作为需求与回退记录；AGENTS.md 陷阱速记 #10（svg 禁止内联）随之移除——其具体指针（`FileTypeIcon` / `src/assets/filetype/`）已不存在，通识留档于本节：**多实例内联同源 svg 会因渐变 id 相同互相串用，svg 资产如需复用应走 URL + `<img>`**。