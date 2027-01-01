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
- `#/desk` 是插画工作台，支持切换黄昏和夜景。点击桌上编号或用左右方向键选择物品。可分享的入口为 `#/desk/model`、`#/desk/board`、`#/desk/vinyl`、`#/desk/portrait` 和 `#/desk/coffee`。插画、窗外风景和头像分别加载，修改 `assets/workbench.svg` 中的布局时需同步调整 `index.html` 的热点位置。
- `#/work` 展示四个精选项目（含本站）及技术问答。仓库链接、简介和封面插图都在 `index.html` 的 `.work-grid` 中，页面加载时无需请求 GitHub API。
- `#/journey` 是海岸慢车纪念票。选站后可读随笔、播放对应配乐，填写昵称可以下载 1440 × 960 的 PNG 车票。昵称只绘制在本机画布上，不写入存储或网址。站点名称和时刻是虚构的，日期取自访客设备。修改 `index.html` 的 `data-stop` 时，与 `journal.js` 的文章 slug 和 `studio.js` 的场景表保持一致。
- `#/journal` 收录 `Epistulae`（7 篇海边随笔与工程笔记，支持分类筛选与阅读时长统计）。编辑 `journal.js` 中的 `letters` 即可增改文章。每篇使用唯一且稳定的英文 `slug`，例如 `tide` 对应 `#/journal/tide`。用 `track` 指定第 1 至 4 首配乐，`image` 对应 `assets/` 下的图片，正文按段落写入 `paragraphs`。目录和搜索结果数自动更新；修改后同步脚本版本号。可选 `imageVariants` 指定尺寸不同的 WebP 版本，浏览器也可回退到 `image`。
- `#/projects` 提供 `Laboratorium`：`Spectrum` 取色器（HEX / RGB 与 CSS 色板导出）、`Unda` 谐波示波器（实时 `Vpp / Vrms / THD / CF` 计算、Web Audio 试听与 ArbExpress CSV 导出），以及 `Flabellum`（折扇画屏）和 `Claviatura`（迷你电钢）。
- `#/projects/matrix` 是 16 × 16 单色点阵画板。支持鼠标、触摸拖动和方向键加空格键。浏览器本地保存最后一个图案，可撤销最近 32 步。可导出 512 × 512 的 PNG 或 `bitmap.h`。每行用一个 `uint16_t`，从上往下排列，最高位对应最左侧的灯。读取第 y 行、第 x 列可以用 `(bitmap[y] >> (15 - x)) & 1u`，x 和 y 均从 0 开始。实际接屏时需按硬件的扫描方向排列。
- `#/projects/memory` 打开 Memoria。按单路推理、标准全注意力、权重和 KV 缓存全部驻留显存的假设估算占用。默认值是示例，可编辑有效权重位宽、层数、KV 头数、头维度等。按预算反推的上下文以 1,024 个 token 为一步，受滑块上限约束，仍需核对模型可用长度。计算在浏览器内完成，不读取硬件信息。实现见 `workbench.js` 与 `workbench.css`。参考 [Hugging Face 对 KV 缓存的说明](https://huggingface.co/blog/kv-cache-quantization)。
- `#/archive` 原画灯箱支持缩略图、左右方向键和触屏滑动。双击或用放大按钮查看两倍细节，拖动可平移画面。键盘支持 `+` 放大、`-` 或 `0` 还原，`Esc` 关闭。
- `#/journal/matrix` 收录交互笔记《把 256 盏灯装进 32 字节》。可逐位开关一行灯，查看二进制和十六进制，再前往点阵画板。手记列表的书签、最近一次未读完的位置、字号和夜间模式存于本机的 `wloeve.reading.v1`。阅读样式与交互见 `reading.css` 和 `reading.js`。
- 三篇海岸随笔可返回各自的车站，链接分别为 `#/journey/august`、`#/journey/tide` 和 `#/journey/midnight`。分享链接不会附加昵称。
- `#/explore` 的 Horologium 支持 1 到 90 分钟的自定义计时。倒计时、提示音开关和当天统计仅记录在本标签页的 `sessionStorage`，刷新时会按截止时间恢复。浏览器若暂停后台页面，提示音可能延迟或被阻止。Votum 可在本机保留最多 30 条心愿，支持移除并撤销上次移除。
- 全局快捷键 `⌘K` / `Ctrl+K` / `/` 可唤起 `Index` 命令面板，搜索手记正文、快速跳转版块、切歌、换封面或触发终端彩蛋（`whoami` / `neofetch` / `520`）。

站内导航使用 Hash 路由，切换文章时沿用原播放器。海岸慢车和点阵画板使用 `studio.css` 和 `studio.js`，路由和实验室切换在 `atelier.js` 中维护。由 GPT 实现本次内容扩展与交互，原画、原站设计及音乐署名见上方。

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

### GPT 分支：体验与可访问性改进

- 手记支持标题、正文与关键词检索；分类与数量随 `journal.js` 自动更新。目录显示摘要、阅读时长和配乐，阅读页提供可直接分享的文章链接。
- 精选项目增加本站自身的开发案例。桌面手记采用随滚动保持的唱片布局，手机端使用紧凑的唱片控制区。首页景深主视觉与原画资产保持原样。
- Spectrum 增加黑/白文字对比度参考和本机色彩口袋（最多 8 枚，支持移除与 CSS 导出），不向服务器发送收藏数据。
- 键盘导航改进：跳过封面、导航当前状态、弹窗焦点循环/恢复、移动菜单状态，以及实验室标签的方向键切换；关闭的弹层不进入 Tab 序列。
- 首屏人物和光影遮罩共用同源请求，工作台插画、播放器彩蛋、折扇纹理、展廊素材与实验室图像在需要时加载；隐藏页面时暂停时钟更新。首屏关键画面不延迟加载。

可选回归测试（不会给站点引入构建依赖）：安装 Python Playwright 和 Chromium 后运行 `python3 _tools/smoke.py` 与 `python3 _tools/smoke.py --mobile`。脚本启动临时本地 HTTP 服务，验证交互、检查浏览器错误与横向溢出，并输出初次加载的本地资源字节数。可用 `--screenshots ./screenshots` 查看布局。

### 第二轮优化

- 明信片与阅读页新增 `assets/responsive/` 下的 WebP 派生图片，保留原始 JPEG、首屏原画和取色器源图。浏览器按显示宽度选择适合的尺寸并回退到原图。
- 建站手记「零构建个人主页的几个取舍」收录在 `#/journal/vinyl`。
- `#/projects/spectrum`、`#/projects/unda` 可直达指定实验；取色画面可用方向键微调采样点。
- 原画灯箱支持触屏水平滑动切换，并在每幅画面下显示画师署名。
- `python3 _tools/responsive.py`（可选，需 Pillow）可重建派生图。测试脚本新增视口宽高、减少动态效果选项以及四套封面和深链接回归。
- 未启用 JavaScript 时提供保留首屏画面与真实 GitHub 链接的简化静态导航，可用 `python3 _tools/smoke.py --mobile --no-js` 验证。
