// Each slug is a permanent #/journal/<slug> link. Track numbers match the audio deck (1–4).
const letters = [
  {
    slug: "oscillator",
    title: "把傅里叶公式接上示波器",
    category: "工程笔记",
    group: "tech",
    track: 2,
    image: "hero-banner.jpg",
    imageVariants: [{ file: "responsive/hero-banner-1600.webp", width: 1600 }],
    alt: "暮色海湾与城市天际线远景",
    dek: "用 C++ 写任意波发生器 CSV 导出工具，再把谐波叠加搬进浏览器里的 Unda。",
    quote: "屏幕上的荧光轮廓和桌边真实示波器重合的那一秒，公式才算真正跑通了。",
    paragraphs: [
      "最早写 `ArbExpress-Harmonic-Generator` 时，需求很直接：给任意波信号发生器送一组带指定奇次谐波的合成波形，不想每次都在表格软件里手拖上千行采样点。",
      "于是用 C++ 写了个小工具，把基波幅度 A₁、各次谐波权重和初始相位 φ 放进统一的叠加公式，直接算出归一化采样数组，并顺带汇总 Vpp、Vrms 和 THD。",
      "导出的 CSV 灌进信号源后，在示波器上看着正弦波随着三次、五次谐波权重增加一步步变陡，或者像 `Unda` 默认的 `Campana` 那样长出铃铛一样的泛音轮廓，比干盯数值直观得多。",
      "后来给主页扩建 `Laboratorium · Unda` 时，我把同一套计算逻辑搬到了前端：Canvas 实时画出两整周期波形，Web Audio 的 `createPeriodicWave` 则按同样的傅里叶系数直接发声。",
      "不管是桌面端小工具还是浏览器里的静态页面，把抽象公式做成能拖、能听、能直接导出验证的东西，一直是最有意思的部分。"
    ]
  },
  {
    slug: "local-silicon",
    title: "离线显存里的命令行工具",
    category: "工程笔记",
    group: "tech",
    track: 3,
    image: "gallery-neon-drive.jpg",
    imageVariants: [{ file: "responsive/gallery-neon-drive-1600.webp", width: 1600 }],
    alt: "月光下的霓虹海岸公路",
    dek: "为什么写了 W-cli 和局域网互传脚本：少折腾云端，把高频小麻烦解决干净。",
    quote: "不用登录、不弹订阅窗，终端里只闪一行等待提示符，用起来反而最省心。",
    paragraphs: [
      "在本地显存里跑大模型最大的好处是没有调用焦虑：断网也能用，机箱风扇稳住以后，整台机器就是一块完全可控的试验台。",
      "实际写代码时最烦的是切换成本：图形聊天框和编辑器之间来回粘贴很割裂，上一份权重没卸载干净时，新模型刚载入就会把内存顶进 Swap。",
      "`W-cli` 就是冲着这两点写的。终端里输入 `@` 直接把项目源码摘进上下文；切换更小的本地模型前，先确认旧推理进程彻底释放，并在状态栏如实地标出剩余内存、Swap 和每秒 token 速率。",
      "`Intranet-File-Transfer` 也是同样的想法。iPad 上的图或电脑里的归档包懒得插线、也不想绕第三方网盘，局域网跑一个 Python 脚本，两边打开同一个地址就能断点续传。",
      "平时在 C++、Rust、Python 和嵌入式 PIO 之间来回切，不一定非要做多大的平台，把每天真会碰到的几件事做顺手就够了。"
    ]
  },
  {
    slug: "vinyl",
    title: "零构建个人主页的几个取舍",
    category: "建站手记",
    group: "tech",
    track: 4,
    image: "vinyl-studio.jpg",
    imageVariants: [{ file: "responsive/vinyl-studio-1024.webp", width: 1024 }],
    alt: "傍晚窗边的红色唱片和耳机",
    dek: "不用打包器、不靠后端：常驻唱片播放器、Hash 路由和首屏资源加载策略。",
    quote: "好的性能优化，不是把画面砍扁，而是让暂时看不见的东西晚一点加载。",
    paragraphs: [
      "这个站一直保持纯静态 HTML / CSS / JS，丢到 GitHub Pages 就能跑，不需要构建流水线。最早定下的取舍是：看画集时界面尽量安静，但切到任意版块都能随时控歌、切曲。",
      "所以右下角留了一颗可收起的唱片球，平时只剩旋转缩略图和一圈进度描边。正文和阅读页通过 Hash 路由在 `<main id=\"home\">` 与 `<main id=\"reader\">` 之间切换，底部的 `<audio>` 节点全程不卸载，读文章不会断歌。",
      "首屏由背景风景、景深文字、透明人物原画和粒子层叠而成，因此首屏素材保持高优先级；画集、实验室和折扇纹理则交给 `IntersectionObserver` 在滚动接近或打开弹层时才挂载。",
      "非首屏风景图额外准备了 WebP 派生图，原 JPEG 继续作为回退。取色器 `Spectrum` 始终读取原始像素，避免有损重压悄悄改掉采样色值。",
      "外部字体也改为 `window.load` 之后再异步引入，配合页面隐藏时暂停时钟和离屏停止粒子循环，手机端首屏不会再被字体 CDN 拖住。"
    ]
  },
  {
    slug: "tide",
    title: "晚课后坐一站靠海的车",
    category: "随笔",
    group: "essay",
    track: 1,
    image: "scene-twilight.jpg",
    imageVariants: [{ file: "responsive/scene-twilight-800.webp", width: 800 }, { file: "responsive/scene-twilight-1344.webp", width: 1344 }],
    alt: "晚霞下延伸向海面的铁轨",
    dek: "下课或从实验室出来，在 80 BPM 的晚霞里坐一站慢车。",
    quote: "窗外的桥栏杆把橘红色夕阳切成一格一格，刚好踩在耳机的贝斯线上。",
    paragraphs: [
      "傍晚六点半的跨海桥，路灯还没全亮，水面上先映出来的是云层边上那条泛红的光带。",
      "刚好赶上这个点往海岸方向坐车，靠窗的位置最适合放空。远处轨道尽头还留着一点天黑前的钴蓝，近处一根根掠过去的护栏把光切成很稳的节拍。",
      "《Vespera》就是这种介于白天和夜里的 80 BPM 速度，不赶时间。把书包往腿上一放，听着电钢琴和反拍军鼓，一天的疲惫很快就能沉下去。",
      "白天在屏幕前习惯了按帧率、延迟和报错信息看世界，上了桥以后时间反而慢下来，只剩下一段完整且不用急着处理的路程。",
      "下匝道之后楼和霓虹重新多起来，好在耳机里副歌还没播完，正好够把这段路听完。"
    ]
  },
  {
    slug: "midnight",
    title: "十一点半的雨和自动售货机",
    category: "随笔",
    group: "essay",
    track: 2,
    image: "scene-midnight.jpg",
    imageVariants: [{ file: "responsive/scene-midnight-800.webp", width: 800 }, { file: "responsive/scene-midnight-1344.webp", width: 1344 }],
    alt: "雨后的海边公路和亮着灯的自动售货机",
    dek: "夏季阵雨停在夜里十一点半，沿海公路只剩售货机和未熄的路灯。",
    quote: "湿润的柏油路面像一块低配显示器，把海岸线的灯火歪歪斜斜地镜像了一遍。",
    paragraphs: [
      "夏夜十一点半的阵雨来得急、停得也干脆。从便利店屋檐走出来时，公路刚被洗过一遍，空气里有点海风的咸味。",
      "转角那台蓝白色的自动售货机还亮着灯，在空站台旁边格外显眼。铝罐掉进取货口那一声闷响，大概是方圆几百米里最清楚的声音。",
      "原本还要等的车刚在上一刻转过弯去，干脆没追。戴上耳机放《Nocturnum》，沿着反光的路面多走一两站，反倒比等车轻松。",
      "远处航标灯和吊车的倒影被水洼踩碎，过两秒又合上。白天被各种窗口和消息切碎的注意力，到了这种安静路段总算能缓口气。"
    ]
  },
  {
    slug: "august",
    title: "为什么喜欢梦核和旧动画的夏天",
    category: "随笔",
    group: "essay",
    track: 3,
    image: "gallery-pastel-cloud.jpg",
    imageVariants: [{ file: "responsive/gallery-pastel-cloud-1600.webp", width: 1600 }],
    alt: "蓝天下面朝大海的无人站台",
    dek: "挑封面和配色彩时，我总是下意识回到那种清透、安静、带点胶片感的画面。",
    quote: "无人站台的木椅背后没有时间表，只有一整片不用刷新的夏天。",
    paragraphs: [
      "我一直很喜欢带一点怀旧胶片和 Dreamcore 质感的画面：亮蓝色的天、像旧动画背景一样的积云，还有面朝大海、很少有人的小站。",
      "平时给主页挑封面、调 `Spectrum` 里的配色，也会不自觉往这种感觉上靠——明度清透、带点海风感，同时保留一点颗粒噪点和褪色暖黄，不至于轻飘到没有重量。",
      "《Aestas》这首曲子偏轻快，放在这些画面的背景里很合适。很多时候并不需要复杂的视觉效果，色彩和构图对了，页面自己就能安静下来。"
    ]
  },
  {
    slug: "matrix",
    title: "把 256 盏灯装进 32 字节",
    category: "工程笔记",
    group: "tech",
    author: "GPT 编辑",
    track: 4,
    image: "matrix-board.svg",
    alt: "琥珀色点阵模块上亮起的字母 W",
    dek: "点亮一行里的两颗灯，看它们怎样变成 C 数组里的一个数。",
    quote: "如果画面左右颠倒，先单独点亮左上角。一个不对称的图案比一颗心更容易暴露问题。",
    paragraphs: [
      "打开本站的点阵画板。默认字母 W 占了好几行，但如果每颗灯只需要记录亮和灭两种状态，一幅图就只需要 16 × 16 个比特。每 8 个比特装进 1 字节，正好是 32 字节。",
      "试着点一下下面这排灯。我们约定最左边是第 15 位，最右边是第 0 位。单独点亮左边得到 `0x8000`，单独点亮右边得到 `0x0001`，两边一起亮就是 `0x8001`。",
      "画板把每行存成一个 `uint16_t`，第一行放进 `bitmap[0]`。假如想读第 y 行、第 x 列，行号和列号都从 0 数起，表达式 `(bitmap[y] >> (15 - x)) & 1u` 就能取出那一位。",
      "把图案送上真实的点阵屏之前，还要看驱动芯片怎样接线。有的屏按行扫描，有的按列扫描。即使每行都是 16 位，先发高字节还是低字节也会影响结果。可以先画一个 L，观察横线和竖线的位置，再决定要不要翻转或转置。",
      "最后回到画板，选「电车」预设，改动一盏车灯。对照下方代码，只有一行的十六进制数会变。下载 `bitmap.h`，就能把这辆小车带到自己的程序里。"
    ]
  }
];
