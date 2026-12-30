# WLOEVE // Personal Atelier

**Wloeve** 的纯静态个人主页（零构建依赖，推送至 GitHub Pages 即上线）。

- **站长**：Wloeve
- **自设设计与原画**：大小姐
- **网页设计与 4 首原创 BGM**：Gemini

## 核心亮点
- **多平面景深主视觉与后期摄影合成**：将画师「大小姐」的四幅透明 Alpha 原画与配套风景背景结合，叠加中景空气薄雾、3 重轮廓光影遮罩、统一调色 LUT 与弥散辉光，让巨幅 `WELCOME` 景深字样自然落在人物背后，配合自定义 `W` Logo 品牌字标。
- **「扇面画屏」高定折扇封面切换**：四片带细金扇骨与丝绸流苏的折扇封面选择器（海风晴午 / 玫瑰花房 / 冬港微雪 / 绯月夜色），支持键盘方向键与鼠标交互预览，实时切换全屏景深封面与氛围粒子。
- **原地变形黑胶悬浮播放器 & 午夜红胶电台**：常驻右下角播放 4 首原创 BGM（自动加载音频内置真实专辑封面与 `MediaSession` 信息），空闲时平滑收拢为带环形进度光环的磨砂唱片球，支持明暗自适应歌单抽屉、实时 Web Audio FFT 频谱与细雨黑胶底噪。
- **原画展廊 & 互动工坊**：滚动展开沉浸展区、4 格自设原画展廊与键盘灯箱、完整八度迷你电钢、星愿漂流瓶、慢时光专注计时器与拟物 3D `MEMORY SLOT` 彩蛋老虎机。

## 海边工作室

在仓库根目录运行 `python3 -m http.server 8765 --bind 127.0.0.1`，访问 [本地主页](http://127.0.0.1:8765/)。取色器需要同源访问插画，直接双击 HTML 文件可能受浏览器限制。发布到 GitHub Pages 时可直接使用仓库中的静态文件。

- `#/about` 展示个人简介与海岸明信片（Aurora / Crepusculum / Media Nox）。编辑 `index.html` 中的 `.post-scene` 可调整每张卡片的场景、OC 前景和标题。
- `#/work` 展示三个精选项目、技术问答及 `Nunc` 此刻状态条。仓库链接、简介和封面插图都在 `index.html` 的 `.work-grid` 中，页面加载时无需请求 GitHub API。
- `#/journal` 收录 `Epistulae`（6 篇海边随笔与工程笔记，支持分类筛选与阅读时长统计）。编辑 `journal.js` 中的 `letters` 即可增改文章。每篇使用唯一且稳定的英文 `slug`，例如 `tide` 对应 `#/journal/tide`。用 `track` 指定第 1 至 4 首配乐，`image` 对应 `assets/` 下的图片，正文按段落写入 `paragraphs`。修改后记得同步首页篇数和脚本版本号（当前 `journal.js?v=6`、`atelier.js?v=10`、`app.js?v=27`、`style.css?v=26`、`atelier.css?v=10`）。
- `#/projects` 提供 `Laboratorium`：`Spectrum` 取色器（HEX / RGB 与 CSS 色板导出）、`Unda` 谐波示波器（实时 `Vpp / Vrms / THD / CF` 计算、Web Audio 试听与 ArbExpress CSV 导出），以及 `Flabellum`（折扇画屏）和 `Claviatura`（迷你电钢）。
- 全局快捷键 `⌘K` / `Ctrl+K` / `/` 可唤起 `Index` 命令面板，快速跳转版块、切歌、换封面或触发终端彩蛋（`whoami` / `neofetch` / `520`）。

站内导航使用 Hash 路由，切换文章时沿用原播放器。新增样式和交互分别放在 `atelier.css` 和 `atelier.js`。由 GPT 实现本次内容扩展与交互，原画、原站设计及音乐署名见上方。

`vendor/motion-mini.js` 是 Motion 12.43.0 的本地精简包，许可见 `vendor/motion-LICENSE.txt`。站点本身无需安装依赖。如需重建，在独立临时目录安装 `motion@12.43.0` 和 `esbuild@0.28.2`，在 `mini.js` 写入 `export { animate } from "motion/mini";`，执行 `npx esbuild mini.js --bundle --minify --global-name=MotionMini --outfile=motion-mini.js`。

### 动效维护

- Motion Mini 控制邮戳、明信片和抽出唱片的动作。样式和交互见 `atelier.css` 与 `atelier.js`。
- `illustrations.js` 在作品插图可见时加载 Anime.js 时间轴，控制终端描线、输入光标、文件夹与旋钮。示波器还会加载 Lottie Web 和 `assets/scope.json`。静态 SVG 可独立显示，系统开启「减少动态效果」时不会主动加载这些动画包。
- 波形关键帧由 Manim 的贝塞尔曲线工具离线生成。要重新生成，在安装 Manim 0.22.1 与 NumPy 的 Python 环境中运行 `python3 _tools/scope.py`。浏览器端不运行 Python。

重建项目插画所用的两个本地模块时，在临时目录安装 `animejs@4.5.0`、`lottie-web@5.13.0` 和 `esbuild@0.28.2`。执行以下命令，将两个输出文件和对应的 MIT 许可一起保存在 `vendor/`。

```sh
echo 'export {createTimeline} from "animejs";' | npx esbuild --bundle --minify --format=esm --outfile=anime-timeline.mjs
echo 'export {default} from "lottie-web/build/player/lottie_light.js";' | npx esbuild --bundle --minify --format=esm --outfile=lottie-light.mjs
```
