# Orcheng 全量改名（kunpeng-modeler · React 线重做版）

- 日期：2026-12-12（v2，重做）
- 分支：`refactor/orcheng-rename-v2`（自 `origin/feat/main-zxh-react-antd-ui` 尖端 84b2039 切出——**React 19 + AntD 6 迁移线**，其基点为最新 main 42e7b69）
- v1 作废说明：首波 `refactor/orcheng-rename` 切自过时 Vue main（091cdaa），未先 fetch 远程——已被 stash 归档（`orcheng-rename-stale-vue-base-2026-12-12`）；教训已入 git 规范（改动前必须确保当前分支是最新代码，规范家=本仓 `.agents/skills/commit-standards`）
- 需求：用户指令——modeler 必须基于 React 版本改动（react 未合 main 就直接叠未合并分支）；npm 侧今日限流，`@orcheng/*@2026.12.2` 发布另行安排

## 改动面（React 线实测，v2 全量）

- **内核依赖**：package.json 10 个 `@kunpeng-io/*`（含 **bpm-i18n** 新名）→ `@orcheng/*@2026.12.2`；版本 2026.11.1 → 2026.12.2；name → `orcheng-modeler`
- **源码（TSX）**：BpmnModeler.tsx / DmnModeler.tsx / DesignerView.tsx 的 `@orcheng/*` 导入 + `OrchengPropertiesProviderModule` / `OrchengBehaviorModule` 类名（新内核实测导出）；i18n 三语言包（en/zh-CN/**zh-TW**）productName+copyright；`i18n/index.ts` 与 stores 的 localStorage 键 orcheng-lang/theme-mode/panel-width/problems-height；index.html FOUC 防闪脚本内联键同步
- **模板**：`xmlns:orcheng="http://anyilanxin.com/schema/orcheng/1.0"`、exporter `Orcheng Modeler`、executionPlatform `Orcheng Cloud`（与引擎常量一致）
- **Tauri/Rust**：productName/identifier `com.anyilanxin.orcheng`/窗口标题/Cargo name+lib `orcheng_modeler_lib`/main.rs/Info.plist 4 处 UTI/Cargo.lock 联动（注意 CRLF：`\r?\n` 匹配）
- **NOTICE/README/AGENTS/docs**：品牌位与现行引用换 orcheng；保留项=兄弟仓名（kunpeng-bpm/kunpeng-engine/kunpeng-bpm-inner 路径与 URL）、`AnYiBpmnDesignerKunpeng.vue` 历史参照 ×4、历史立项文档旧名、`dist/index.html` 构建产物噪声
- `.npmrc`：`@orcheng:registry` 直连官方源

## 验证门（已过，2026-12-12）

- `@orcheng/*@2026.12.2` 发布成功（28 包终验全对）后：`pnpm install`（第 3 轮，前两轮卡 .npmrc 缺 @orcheng 直连行走镜像报 ERR_PNPM_NO_MATCHING_VERSION，补行即通）+ `pnpm build` 全绿
- 桌面端 dmg/NSIS 打包平台绑定（用户在目标平台验证）

## 与全线的版本契约

- bpm 仓 `refactor/orcheng-rename-v2`（自 origin/main 41b11cb）：28 包 @2026.12.2 门链全绿、tarball 备好待发；旧 `@orcheng/*@2026.12.1`（过时基线产物）发布时一并 deprecate；`@orcheng/i18n` 旧名包由 `@orcheng/bpm-i18n` 取代
- 引擎 webapp 钉 `@orcheng/bpmn-js@2026.12.2`，webappBuild 门同待发布窗口
