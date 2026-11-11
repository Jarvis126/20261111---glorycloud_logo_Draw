# GloryCloud 标志 · 辅助线构建与规整化

用网格 + 正圆的方法重建 GloryCloud 的云朵 G 标志：先测量原稿，再以 **x = 线宽** 为基本单位，把所有尺寸取整到 0.25x，用直线和正圆弧精确生成轮廓，最后输出一个可交互的构建网页和一组可编辑的 SVG / PNG 文件。

所有图形都由 `src/model.js` 里的参数计算生成，没有描摹位图。网页上看到的画面和下载得到的文件来自同一个 SVG 字符串，两者完全一致。

基于这套几何制作的 Logo 辅助线生长动画（展会宣传片结尾用）在另一个仓库 [20261111-GloryCloud_logo_Animation](https://github.com/Jarvis126/20261111-GloryCloud_logo_Animation)。

![展示板：左侧构建图，右侧成品、色值与规格](dist/board@2x.png)

## 快速查看

不需要安装任何东西：下载或克隆仓库后，直接双击 [`dist/index.html`](dist/index.html) 即可离线打开交互网页（电脑和手机浏览器都可以）。现成的矢量文件和图片都在 [`dist/`](dist/) 目录。

| 正圆法构建图 | 纯净 Logo |
| --- | --- |
| ![正圆法构建图](dist/construction-circles@2x.png) | ![纯净 Logo](dist/logo@2x.png) |

## 交付文件（`dist/`）

| 文件 | 内容 |
| --- | --- |
| `index.html` | 单文件交互网页（CSS / JS / 数据全部内联，无外部依赖），双击即可离线打开 |
| `logo.svg`、`logo@2x.png` | 纯净 Logo：4 条闭合路径，无描边、无位图，透明底 |
| `construction-grid.svg / .png` | 网格法构建图：灰色 Logo + 网格 + 尺寸链 |
| `construction-circles.svg / .png` | 正圆法构建图：彩色 Logo + 完整正圆 + 圆心切点 + φ 标注 + 尺寸链 + 细节放大 |
| `construction-dark.svg / .png` | 暗色展示 |
| `board.svg / .png` | 展示板：左侧构建图，右侧成品、色值与规格 |
| `steps.svg / .png` | 分步合集：6 个构建步骤，每步一句说明 |

PNG 均为 2 倍分辨率。SVG 只使用 `path / circle / line / rect / text / clipPath`，圆弧写成不超过 90° 的 `A` 指令，可以直接在 Figma 和 Illustrator 中编辑。

## 网页功能

- **视图**：网格法 / 正圆法 / 暗色展示 / 展示板 / 纯净 Logo
- **分步构建**：6 步，可逐步点击或自动播放
- **图层开关**：网格、基础形（倒角前）、正圆、圆心与切点、标注、尺寸链、细节放大、原稿对照（透明度可调，可按偏差给原稿轮廓着色）
- **缩放与平移**：滚轮或双指缩放、拖动平移、双击适配
- **面板**：规格（全部参数、色值、几何校验）、修正清单（24 处，原值 → 新值 + 原因 + 偏差）、原稿测量（测量值、网格与单位的选择理由、整体偏差）
- **下载**：当前视图 / 展示板 / 分步合集 / 纯净 Logo，每项都能导出 SVG 与 2 倍 PNG

## 构建规则摘要

- 网格：正方形网格，1x 模数、0.25x 细分；外框 11.5x × 7.75x，中轴对称
- 云朵：三个 φ6x 等圆，左右两瓣圆心 (±2.75, 3)x 镜像对称，顶瓣圆心 (0, 4.75)x；内圆同心 φ4x，顶瓣内圆 φ4.5x 下移 0.25x 形成渐细
- 收笔与起笔：顶瓣在内圆 15° 处相切换 φ6x 弧、以 φ0.5x 圆头收笔；右瓣外沿 45° 处内切 φ3x 弧、内沿 15° 处相切换 φ7x 弧，交成尖角
- 字母 G：上钩 φ4x / φ2x 同心弧，下碗 φ4.5x / φ2.5x 同心弧扫掠至 −120°，笔端 φ1x 圆头，中横右上圆角 r 0.5x
- 间隙与倒角：底带以 0.5x 等宽间隙绕开 G；左瓣与顶瓣交角统一 r 0.25x
- 标准色：主色 `#1CB1C8`，辅色 `#34C724`

与原稿的整体偏差：平均 2.7px、95% 的点在 6.9px 以内（原稿 1024px 画布，1x ≈ 77.8px），偏差较大的位置都列在网页的修正清单里。

![分步构建](dist/steps@2x.png)

## 本地开发

需要 Node.js 18 以上。

```bash
npm install
npm run build    # 生成 dist/index.html
npm run export   # 生成 dist/ 下的全部独立 SVG / PNG（需要本机 Chrome，可用 CHROME_PATH 指定路径）
npm run dev      # 本地预览 http://127.0.0.1:4317，修改 src/ 后自动重建
npm run check    # 检查轮廓闭合与相切，并输出与原稿的分段偏差
```

原稿测量需要 Python 3：

```bash
pip install -r tools/requirements.txt
python3 tools/measure.py         # 提取原稿亚像素轮廓 → data/original.json
npm run analyze                  # 逐段拟合、线宽、间隙、角度与偏差 → data/analysis.json
```

## 与生长动画仓库的关系

生长动画仓库的 `源码/src/` 里有 5 个文件拷贝自本仓库的 `src/`：`geom.js`、`model.js`、`construction.js`、`render.js`、`svg.js`。修改标志参数后，把这 5 个文件同步过去再重新构建动画，动画就会和规范保持一致。

## 目录结构

```
src/
  geom.js          直线与正圆的几何工具：交点、外切倒角、端头圆、相切换弧
  model.js         标志参数（单位 x）与四条闭合轮廓的构建
  construction.js  辅助元素目录：正圆、圆心、切点、角度、关键线、尺寸链、细节放大、分步说明
  render.js        所有视图、图层、分步、展示板与纯净 Logo 的 SVG 生成
  spec.js          规格参数、原稿测量值、修正清单、偏差说明
  analysis.js      原稿逐段拟合、线宽与间隙测量
  deviation.js     原稿与重建轮廓的配准和偏差
  app.js / app.css / index.html   交互网页
scripts/           build / export / dev / analyze / fit（check）
tools/             原稿轮廓提取脚本与 Python 依赖
data/              原稿轮廓与分析结果
dist/              交付文件（由 npm run build / export 生成）
assets/            原稿与风格参考图
```
