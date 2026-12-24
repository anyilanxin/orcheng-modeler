# 文件类型图标设计文档（.bpmn / .dmn）

> 本文档记录 .bpmn / .dmn 文件类型图标的最终设计方案、设计参数和重新生成流程，方便下次修改时直接复用，无需重新摸索。

## 最终效果（2026-12-24 定稿：文档 + O 环）

**沿用上一代 Office 文档造型不动**（纸张 + 右上折角 + 5 段渐变 + 投影），两处变化：

1. **中心类型符号外套品牌开放方弧 O**（右上缺口 = 顺序流出口）——品牌由 O 环承担
2. **取消左下角 Orcheng 徽标**

类型符号与颜色均不变（BPMN 齿轮 `#165DFF` / DMN 决策表 `#8b5cf6`）。设计比选过程（A 纯徽记 / B 渐变瓷砖 / C 文档+O环）存档于仓内 `原型/文件图标-方弧O融合.html`。

## 设计参数（viewBox 0 0 1024 1024）

### 文档造型（与上一代完全一致）

- 文档路径：`M180 90 L660 90 L860 290 L860 930 Q860 960 830 960 L210 960 Q180 960 180 930 Z`，柔和投影 `#000` opacity 0.08 偏移 (6,10)
- 背景渐变（顶亮底深 5 段）：BPMN `#ffffff→#f5f9ff→#e0eafa→#c4d6f0→#a8c0e8`；DMN `#ffffff→#faf6ff→#ece0f8→#d0bdec→#b89ee0`
- 折角：`M660 90 L860 290 L710 290 Q660 290 660 240 Z`，对角渐变 BPMN `#eef4fc→#aebbdb` / DMN `#f4edfb→#c9b1de`，1.5px 描边 `#dce6f3` / `#e4d9f0`

### 中心：O 环 + 类型符号（嵌套组合组）

- `<g transform="translate(270 275) scale(2.5)">`——O 以 0.6 倍文档宽居中于文档中心 (520,525)：O 含描边外缘宽 171 × 2.5 ≈ 427，translate = 中心 − 100×scale
- **方弧 O 外圈**：路径见 inner 仓 brand-identity 技能 `01-logo-squircle-o.md`，宽 11（随组缩放渲染为 27.5），round cap/join，右上缺口朝向折角；**外圈颜色随类型色**——BPMN `#2563EB`（品牌蓝）/ DMN `#8b5cf6`（与决策表同紫，2026-12-24 用户裁决：DMN 外圈不应用品牌蓝）
- **内芯**（嵌套在 O 组内，沿用 200 视图的统一比例）：
  - BPMN 齿轮：`transform="translate(43.6 43.6) scale(4.7)"`，fill `#165DFF`
  - DMN 决策表：`transform="translate(34.6 34.6) scale(5.45)"`，fill `#8b5cf6`（表格 18 单位宽比齿轮 21 单位窄，放大补齐视觉重量）
- 方弧 O 的"事件圆 + 并行三竖线"在文件图标中让位给类型符号，单形几何本身未动

## 文件清单

源文件位于 `src-tauri/icons/filetype/`：

| 文件 | 用途 |
| --- | --- |
| `bpmn.svg` / `dmn.svg` | **SVG 源文件（修改设计的入口）** |
| `bpmn-1024.png` / `dmn-1024.png` | 1024×1024 高清 PNG（生成其他格式的基底） |
| `bpmn.icns` / `dmn.icns` | macOS 文件类型图标 |
| `bpmn.ico` / `dmn.ico` | Windows 文件类型图标（含 16/32/48/256） |
| `bpmn-{16,22,24,32,48,64,128,256,512}.png` | Linux hicolor + 多尺寸 |
| `bpmn.iconset/` / `dmn.iconset/` | iconutil 生成 icns 的中间产物 |

## 修改设计后的重新生成流程

### 1. 编辑 SVG 源文件

修改 `bpmn.svg` 和/或 `dmn.svg`。

### 2. 渲染所有尺寸 PNG + icns

> 本机用 `rsvg-convert`（/usr/local/bin，homebrew librsvg）光栅化；`@resvg/resvg-js` 与 `png-to-ico` **不在本仓 package.json**（图标再生成是低频操作，不为它引入依赖）。

```bash
cd src-tauri/icons/filetype
for t in bpmn dmn; do
  for s in 16 22 24 32 48 64 128 256 512 1024; do rsvg-convert -w $s -h $s "$t.svg" -o "$t-$s.png"; done
  rm -rf "$t.iconset" && mkdir "$t.iconset"
  rsvg-convert -w 16 -h 16 "$t.svg" -o "$t.iconset/icon_16x16.png"
  rsvg-convert -w 32 -h 32 "$t.svg" -o "$t.iconset/icon_16x16@2x.png"
  rsvg-convert -w 32 -h 32 "$t.svg" -o "$t.iconset/icon_32x32.png"
  rsvg-convert -w 64 -h 64 "$t.svg" -o "$t.iconset/icon_32x32@2x.png"
  rsvg-convert -w 128 -h 128 "$t.svg" -o "$t.iconset/icon_128x128.png"
  rsvg-convert -w 256 -h 256 "$t.svg" -o "$t.iconset/icon_128x128@2x.png"
  rsvg-convert -w 256 -h 256 "$t.svg" -o "$t.iconset/icon_256x256.png"
  rsvg-convert -w 512 -h 512 "$t.svg" -o "$t.iconset/icon_256x256@2x.png"
  rsvg-convert -w 512 -h 512 "$t.svg" -o "$t.iconset/icon_512x512.png"
  rsvg-convert -w 1024 -h 1024 "$t.svg" -o "$t.iconset/icon_512x512@2x.png"
  iconutil -c icns "$t.iconset" -o "$t.icns"
done
```

### 3. 生成 ICO（Windows）

ICO 是简单容器格式（6 字节头 + 16 字节/图的目录 + PNG 数据块），Node 标准库即可打包、无需 png-to-ico：

```bash
node -e '
const fs=require("fs");
function packIco(pngs){
  const header=Buffer.alloc(6);
  header.writeUInt16LE(0,0);header.writeUInt16LE(1,2);header.writeUInt16LE(pngs.length,4);
  const dir=Buffer.alloc(16*pngs.length);let offset=6+16*pngs.length;const blobs=[];
  pngs.forEach((p,i)=>{
    const o=i*16,s=p.size;
    dir.writeUInt8(s>=256?0:s,o);dir.writeUInt8(s>=256?0:s,o+1);
    dir.writeUInt8(0,o+2);dir.writeUInt8(0,o+3);
    dir.writeUInt16LE(1,o+4);dir.writeUInt16LE(32,o+6);
    dir.writeUInt32LE(p.buf.length,o+8);dir.writeUInt32LE(offset,o+12);
    offset+=p.buf.length;blobs.push(p.buf);
  });
  return Buffer.concat([header,dir,...blobs]);
}
for(const t of ["bpmn","dmn"]){
  fs.writeFileSync(t+".ico",packIco([16,32,48,256].map(s=>({size:s,buf:fs.readFileSync(t+"-"+s+".png")}))));
}'
```

### 4. 重新 build dmg（正式发布）

```bash
pnpm tauri build
```

新 icns 会自动打包进 `.app/Contents/Resources/`（tauri.conf.json 的 resources 映射 `icons/filetype/*.icns`）。

### 5. 即时验证（不 rebuild，注入到已安装 app）

```bash
APP="/Applications/Orcheng Modeler.app"
cp bpmn.icns dmn.icns "$APP/Contents/Resources/"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$APP"
killall Finder Dock
```

## 配色速查

| 元素 | 值 |
| --- | --- |
| 方弧 O 外圈 | BPMN `#2563EB`（品牌蓝）/ DMN `#8b5cf6`（随类型紫，与芯同色） |
| BPMN 齿轮内芯 | `#165DFF`（现行类型蓝，不变） |
| DMN 决策表内芯 | `#8b5cf6`（现行类型紫，不变） |
| 文档底色（最深）/折角深色 | BPMN `#a8c0e8` / `#aebbdb`；DMN `#b89ee0` / `#c9b1de` |

## 设计历史要点

- **2026-12-24 整体换代（现行）**：Office 文档风（纸张 + 折角 + 中心彩符 + 左下角徽标）→ 文档造型不动，中心符号外套开放方弧 O、取消左下角徽标。用户定稿方向（原话大意）："以前的不动，把左下角的角标换成中间图形添加外圈开放的 O"。迭代过程：先做了与应用图标同族的渐变瓷砖（用户否决：文件预览图标不能与应用 logo 撞形），再做透明底纯 O 徽记（用户否决：不要透明、要保留文档），最终落 C 方案；内芯换色/白芯变体也被否决（"颜色不要换了"）。设计比选全程存档于仓内 `原型/文件图标-方弧O融合.html`。上一代文档风 SVG 原件在 git 历史（本次换代提交的父版本）；更早的 anyilanxin K 徽标版存档于 inner 仓 brand-identity 技能 `legacy/modeler-icon-2026-12/`
- **2026-12-15 徽标换代（已随本次换代终止）**：左下角徽标由 anyilanxin 紫粉渐变 K 换成 Orcheng 品牌单形；该形态随 2026-12-24 换代一并取消（品牌改由 O 外圈承担）
- 旧文档风技术要点（留档备用）：折角阴影线实测太重已移除；徽标 opacity 0.58→1.0 调试史；边缘立体感最终用纯 5 段垂直渐变模拟（resvg 不支持 feGaussianBlur）
