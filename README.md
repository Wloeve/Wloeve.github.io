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

- `#/about` 展示个人简介与海岸明信片。编辑 `index.html` 中的 `.post-scene` 可调整每张卡片的场景、OC 前景和标题。
- `#/work` 展示三个精选项目及技术问答。仓库链接、简介和封面插图都在 `index.html` 的 `.work-grid` 中，页面加载时无需请求 GitHub API。
- `#/journal` 收录留声手记。编辑 `journal.js` 中的 `letters` 即可增改文章。每篇使用唯一且稳定的英文 `slug`，例如 `tide` 对应 `#/journal/tide`。用 `track` 指定第 1 至 4 首配乐，`image` 对应 `assets/` 下的图片，正文按段落写入 `paragraphs`。修改后记得同步首页篇数和脚本版本号。
- `#/projects` 提供海岸取色器、扇面画屏和迷你电钢。取色器在本地读取像素，只有点击复制按钮才会写入剪贴板。

站内导航使用 Hash 路由，切换文章时沿用原播放器。新增样式和交互分别放在 `atelier.css` 和 `atelier.js`。由 GPT 实现本次内容扩展与交互，原画、原站设计及音乐署名见上方。

`vendor/motion-mini.js` 是 Motion 12.43.0 的本地精简包，许可见 `vendor/motion-LICENSE.txt`。站点本身无需安装依赖。如需重建，在独立临时目录安装 `motion@12.43.0` 和 `esbuild@0.28.2`，在 `mini.js` 写入 `export { animate } from "motion/mini";`，执行 `npx esbuild mini.js --bundle --minify --global-name=MotionMini --outfile=motion-mini.js`。
