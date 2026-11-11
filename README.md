# GloryCloud 标志 · 辅助线构建与规整化

用网格 + 正圆的方法重建 GloryCloud 的云朵 G 标志：先测量原稿，再以 **x = 线宽** 为基本单位，把所有尺寸取整到 0.25x，用直线和正圆弧精确生成轮廓，最后输出一个可交互的构建网页和一组可编辑的 SVG / PNG 文件。

所有图形都由 `src/model.js` 里的参数计算生成，没有描摹位图。网页上看到的画面和下载得到的文件来自同一个 SVG 字符串，两者完全一致。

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
| `animation/index.html` | Logo 辅助线生长动画（网页嵌入版，单文件），支持播放 / 暂停、拖动进度、循环、全屏，可在浏览器内导出 MP4 |
| `animation/glorycloud-logo-growth-4k-30fps.mp4` | 现成成片：3840 × 2160 · 30fps · 10 秒 · 无声 |
| `animation/glorycloud-logo-growth-1080p-60fps.mp4` | 现成成片：1920 × 1080 · 60fps · 10 秒 · 无声 |
| `glorycloud-logo-growth-animation.zip` | 动画独立包：解压得到「光络云 Logo 生长动画」文件夹（播放器、两个成片、可独立构建的源码与说明） |

PNG 均为 2 倍分辨率。SVG 只使用 `path / circle / line / rect / text / clipPath`，圆弧写成不超过 90° 的 `A` 指令，可以直接在 Figma 和 Illustrator 中编辑。

## Logo 生长动画（展会宣传片结尾用）

16:9、浅底网格、无文字、无声，总长 10 秒：网格展开 → 三个 φ6x 圆成形 → 内圆与起笔收笔弧 → G 的构建圆 → 沿辅助线描出轮廓 → 品牌色顺着笔画生长 → 辅助线退场 → 成品停留约 2 秒。动画里的每个圆、每条切线都取自 `src/model.js` 的同一套参数，最后一帧就是标准 Logo。

- **播放**：双击 `dist/animation/index.html`。空格播放 / 暂停，← → 逐 0.1 秒（按住 Shift 为 1 秒），L 循环，F 全屏。
- **导出视频**：点"导出视频"，选择 1920 × 1080 或 3840 × 2160、25 / 30 / 60fps，浏览器本地逐帧渲染并编码为 H.264 MP4（BT.709 标准范围，与离线成片同一规格），不上传任何数据。需要新版 Chrome、Edge 或 Safari 16.4 以上。
- **嵌入网页**：

```html
<iframe src="animation/index.html?autoplay=1&loop=1&controls=0"
        style="width:100%;aspect-ratio:16/9;border:0" allow="fullscreen" title="光络云 Logo 生长动画"></iframe>
```

  参数：`autoplay=1` 自动播放（默认开启）、`loop=1` 循环、`controls=0` 隐藏控制条（适合展会大屏全屏循环）、`t=秒数` 从指定时间开始。

- **重新渲染成片**：`npm run video`（需要本机 Chrome 与 ffmpeg），在无头浏览器中逐帧截取 4K 画面后用 x264 编码。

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
npm run video    # 渲染 dist/animation/ 下的 4K 30fps 与 1080p 60fps 成片（需要 Chrome 与 ffmpeg）
npm run package  # 打包动画独立包 dist/glorycloud-logo-growth-animation.zip（需先 npm run video）
npm run dev      # 本地预览 http://127.0.0.1:4317，修改 src/ 后自动重建
npm run check    # 检查轮廓闭合与相切，并输出与原稿的分段偏差
```

原稿测量需要 Python 3：

```bash
pip install -r tools/requirements.txt
python3 tools/measure.py         # 提取原稿亚像素轮廓 → data/original.json
npm run analyze                  # 逐段拟合、线宽、间隙、角度与偏差 → data/analysis.json
```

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
  anim/            Logo 生长动画：scene.js（场景与时间轴）、easing.js（贝塞尔缓动）、player.js（播放器）、export.js（浏览器内 MP4 导出）
scripts/           build / export / video / package / dev / analyze / fit（check）
packaging/         动画独立包的说明、package.json 与构建 / 渲染脚本模板
tools/             原稿轮廓提取脚本与 Python 依赖
data/              原稿轮廓与分析结果
dist/              交付文件（由 npm run build / export 生成）
assets/            原稿与风格参考图
```
