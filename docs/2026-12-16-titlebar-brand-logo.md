# 标题栏品牌位：移除左上角品牌区

- 日期：2026-12-16
- 状态：已完成（需求经两轮演进，均由用户直接确认）

## 0. 需求变更记录

1. **初版**：标题栏品牌位 emoji `📊` 换成 BrandMark logo（评审门通过，选定"保留蓝底块 + 白色 logo"方案），已实施。
2. **终版（2026-12-16 用户变更）**：实施后用户反馈该品牌位整体多余——窗口右上角已有原生系统标题，左上角再放 logo + "Process Modeler" 文案重复。**用户直接下达指令：整个左上角品牌区移除**。按闭环规则回炉：本节即变更后的需求与方案，用户指令即评审结论。

## 1. 是什么 / 为什么

建模器标题栏左上角有品牌区（22px 蓝色渐变块内嵌 logo + "Process Modeler" 文案，点击回首页）：

- 桌面窗口 `titleBarStyle: "Visible"`（`tauri.conf.json`）已有原生标题栏展示产品名，应用内再重复品牌信息；
- 视觉冗余，压缩标签栏空间。

**归属判定**：宿主层 UI（标题栏 / 主题样式），本仓修改，不涉内核。

## 2. 方案（终版）

整体移除品牌区：

- `TitleBar.tsx` 删除 `.titlebar-left` 品牌块及随之未使用的 `BrandMark` import；
- `ui.css` 删除 `.titlebar-left` / `.brand` / `.brand:hover` / `.brand-dot` / `.brand-name` 规则（grep 确认仅 TitleBar 使用）；
- 标签栏区 `.titlebar-tabs` 自然顶到最左。

功能影响：品牌位点击回首页的入口消失；首页仍可经「更多 → 关闭全部」到达，无功能损失。

## 3. 改动清单

| 文件 | 改动 |
|------|------|
| `src/components/modeler/TitleBar.tsx` | 删除品牌块 JSX + `BrandMark` import |
| `src/styles/ui.css` | 删除 `.titlebar-left` / `.brand*` 共 5 条规则 |

## 4. 验收标准

1. `pnpm build` 通过（门禁）；
2. 标题栏最左直接是标签页区（无 tab 时为 + / 更多按钮），无品牌残留；
3. 亮 / 暗双主题下标题栏正常，原生标题行不受影响（`titleBarStyle: "Visible"` 独立占行）；
4. 标签切换 / 新建 / 更多菜单等行为不受影响。

## 5. 执行记录

- 2026-12-16：初版方案（emoji → logo）评审通过并实施；门禁（tsc + build）通过；
- 2026-12-16：用户变更需求为整体移除品牌区，本节即变更评审记录；实施 + 双主题实测后按此终版提交。

### 验证证据

- 门禁：`npx tsc --noEmit` 通过；`pnpm build` 通过（✓ built in 3.55s）；
- 浏览器实测（`pnpm dev` @1420，2026-12-16）：
  - 亮色主题：标题栏最左直接是标签页区（`模型_1.b...` + ＋ + ⋯），无品牌残留；
  - 暗色主题（切换后）：同形态正常，底色随 `--app-card-color` 翻转；
  - 「＋」下拉新建 BPMN 正常建 tab 并路由到 `/designer/bpmn`，标签切换不受影响。

## 6. 遗留 / 关联

- `pnpm-lock.yaml` 存在与本件无关的同步改动（`package.json` 已固定 `@orcheng/*` 2026.12.3 而 lockfile 滞留在 2026.12.2，`pnpm install` 补齐）——单独 chore 提交，不混入本件。
- `dist/index.html` 为已知跟踪状态构建产物噪声，不卷入。
