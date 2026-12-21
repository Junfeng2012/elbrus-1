# ЭЛЬБРУС-1

> 公开版本：**v1.0.0**（应用内迭代号 v5.79 · 安卓 versionCode 2824）
>
> 本仓库只保留当前这一个版本的代码、测试记录与 Release 资产；旧版本已从分支历史、标签与 Release 中清除。

> 许可证：**MITNC-1.0（MIT + NO CLAUDE）** —— 对除 Anthropic, PBC 及其关联方/受控系统之外的所有人保持 MIT 式宽松许可；详见 [LICENSE](LICENSE) 与 https://github.com/the-shop/mitnc 。注意：因限制特定主体，它属于 source-available（源可用），并非 OSI 认证的开源许可证；Vosk（Apache-2.0）、JNA（LGPL-2.1）等第三方组件仍遵循各自原许可证，不受本文件重新许可。

一个单文件、可离线运行的本地 AI 应用（HTML / CSS / JavaScript，本机自研内核）。左侧是代码日志与 3D 代码意识空间，右侧是对话区；不需要填写任何外部模型 API Key。

> 诚实说明：本仓库与 APK 不包含任何闭源大语言模型权重。文献检索需要联网访问公开文献源；无网或来源限流时只使用本机知识库，查不到就如实说明、不编造。APK 内置 Vosk 离线中文语音识别模型（约 66 MB）用于本机语音输入；网页版在浏览器支持时使用浏览器自带语音识别，不支持时提示直接打字。

## 直接下载

- **安卓安装包**：[elbrus-1-v1.0.0-android.apk](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-1-v1.0.0-android.apk)（versionCode 2824，包名 `su.kombain.app`，Android 5.0+，arm64-v8a；内置离线语音模型，约 52 MB）
- **开源离线包 ZIP**：[elbrus-1-v1.0.0-open-source.zip](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-1-v1.0.0-open-source.zip)
- **单文件网页**：[elbrus-1.html](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-1.html)
- **2 分钟宣传片**：[elbrus-1-promo-2min.mp4](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-1-promo-2min.mp4)
- **v5.72 对话式续作演示**：[elbrus-v572-continue-demo.mp4](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-v572-continue-demo.mp4)
- **v5.69 功能演示**：[elbrus-v569-features-demo.mp4](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-v569-features-demo.mp4)
- **独立游戏示例安装包《平行镜海》**：[elbrus-game-parallel-mirror-v1.0.0.apk](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-game-parallel-mirror-v1.0.0.apk)（独立包名 `su.kombain.creator`，约 68 KB）
- **独立游戏示例游玩视频**：[elbrus-game-parallel-mirror-gameplay.mp4](https://github.com/Junfeng2012/elbrus-1/releases/latest/download/elbrus-game-parallel-mirror-gameplay.mp4)
- 发布页：[Releases · v1.0.0](https://github.com/Junfeng2012/elbrus-1/releases/latest)

## 当前版本功能

- **顶栏状态点 + 四向按钮方向（v5.79 · 当前版本）**：修复顶栏版本号前的状态点被全局零圆角压成白色方块、像缺字的问题——恢复 6px 圆点并显示 `AI v0.xx`，640–960px 同时显示 `ИНЕЙ · 霜`；四向按钮 `↑ ↓ ← →` 读取画布实际 CSS 变换矩阵自动校正方向（若 WebView/画布被翻转会自动补偿），保证按 ↑ 视觉向上、↓ 向下、← 向左、→ 向右；安卓 WebView 启动清缓存并以 `LOAD_NO_CACHE` + `?v=579` 载入，避免更新后仍跑旧 HTML。
- **头像回退（v5.78 · 当前版本）**：按用户要求撤回 v5.77 的六边形 AI 芯片头像，恢复 v5.76 上一版头像——浏览器 favicon、顶栏 `⚙` 徽记、自写身份黑底蓝宝石晶核 SVG、电话/视频通话头像与安卓启动图标全部恢复上一版；三维网络手势、30fps 长测视频与其他功能不变。
- **本机对话**：打开即可离线聊天，不需要填写任何外部模型 API Key；回答走本机自研内核与本地知识库。
- **550W 式反问与追问闭环**：AI 主动反问后，用户回答会被接住并顺势追问下一层；连续追问不重复；话题结束时自然收住，交还话头，回到“用户问、AI 答”。旧版“这个问题暂时没有可核验的现成资料”等生硬兜底不再接在追问链路后面。
- **应用自身离线语音输入**：APK 内置 `vosk-model-small-cn-0.22` 与 `libvosk.so`，用 `AudioRecord` 直接采集麦克风并在本机识别，不调用系统语音服务、不联网、不依赖外接设备；支持长按说话与连续识别，长句分段自动累积，识别结果填入输入框可修改。权限、模型未就绪、取消等状态都有明确提示，取消不会误报。
- **原初根种子**：不预置完整程序。`micrograd` 只保留最初始的“单个标量 + 加法反向节点”，`Natural` 词干器只保留“转小写 + 去末尾复数 s”，二者随应用版本每 `+0.01` 逐阶长出乘法、幂、ReLU、减法、取反、除法、tanh、sigmoid 与更多词干规则；`nanoGPT / minGPT / llama2.c` 等完整外部程序不内置。发现完整程序就拆回初始态。
- **真实文献检索**：说“查一下关于 ×× 的文献 / 论文”，会检索公开文献源 **OpenAlex / arXiv / Crossref**，只把真实标题、作者、年份、来源、链接写入本机知识库，并在左侧三维网络长成白色实心知识点。文献知识点与普通节点点击不弹卡片。
- **三维网络与记忆六角形**：支持 360° 旋转与 0.16–5.00× 缩放；每次聊天新增一个随机位置的空心六角形记忆节点。**只有记忆六角形可以点击，点中只显示这一条记忆自己的保存时间（`YYYY-MM-DD HH:mm`）**；知识点、文献知识点、文件/代码节点、原始核心和空白区域点击都不弹出任何内容。
- **自演化与法律**：每次应用版本 `+0.01` 自动新增/修订内部法律（初始固定 3 条规则）；自演化审计可连续推进多代并自动开启新纪元，不分裂、不复制、始终一个实例。
- **三维网络性能优化**：去掉每帧逐条连线排序与逐条切换画笔状态，按「核心/普通」×「3 档景深」共 6 桶批量描边；节点与记忆数量大时同样分批绘制。压测 1500 节点 / 13283 条连线 / 1200 条记忆：单帧平均绘制 24.07 ms → 12.74 ms（约 1.89×），功能与内置自检保持通过。
- **三维网络手势（v5.77）**：单指拖动 360° 无死角旋转，双指捏合只缩放，右上角 `↑ ↓ ← →` 四键上下左右整体平移；双击或 ⌂ 复位。旧说明：右上角横排 4 个小方块 `↑ ↓ ← →`（同排等距、无中心空洞），按住连续平移、轻点小步平移、双击复位；只整体平移视角，不改旋转/俯仰/缩放，原单指旋转与双指缩放保留，适合单手操作。
- **本机创作工坊（创作 NEW）**：输入文字即可在本机生成可下载的单文件作品，全部离线运行：
  - **游戏**：3D 开放世界（WebGL 第三人称、程序化地形/水面/植被/巨型结构、非火柴人低多边形人形主角、镜头拖动、WASD/方向键、Shift 冲刺、空格跳跃、触屏摇杆与按钮、5 枚数据碎片、北侧传送门、小地图、任务清单，以及接入主应用知识桥的 AI NPC「ЭЛЬБРУС-1」按 E 对话）；另有 11 类 2D 可玩玩法（收集/射击/平台跳跃/解谜/节奏/竞速/塔防/经营/卡牌/格斗/球赛）。题材目录为 30 世界 × 20 玩法 × 10 风格 × 12 氛围 = 72,000 种组合，支持一次列出最多 5000 条未来题材批量生成测试。
  - **照片**：本机 Canvas 生成 1280×800 PNG 概念图，可下载；支持未来主题与配色。原有云端「生图：」通道保留。
  - **视频**：本机 Canvas 程序化动画 + MediaRecorder 录制 1280×720 WebM（2–8 秒），可下载。明确标注为程序化动画，不冒充云端写实模型；原有云端「视频：」通道保留。
  - **网站**：说「登录 GitHub」「打开 https://github.com」「打开最大开源网站」等，会交给设备官方浏览器页面打开，由用户本人登录；不代填、不读取、不保存账号密码或验证码，不绕过验证。
  - **跨平台边界（如实说明）**：生成物是单文件 HTML / PNG / WebM，安卓、iPhone/iPad、Windows、macOS、Linux 的浏览器可直接打开或下载；本应用本身提供安卓 APK 与全平台网页版。原生 iOS 安装包需要苹果签名证书，当前环境不能伪造签名；PC 原生 exe 未单独构建（可用网页版/单文件 HTML）。网站登录只能外开官方页面由用户本人完成。
- **v5.77 三维网络手势重排 + 30fps 平滑长测 + 新头像**：
  - 三维网络操作按用户明确要求重排：**单指拖动 = 360° 无死角旋转**（左右 yaw、上下 pitch 连续累计，无夹角限制）；**双指捏合 = 只缩放大小**（不旋转）；**右上角 ↑ ↓ ← → 四键 = 上下左右整体平移**（左键左、右键右、上键上、下键下，不改旋转/缩放）；双击或 ⌂ 复位。移除旧 ↻ 旋转开关，避免模式误解。
  - 长测视频 v5.77：左半从第 0 秒只有 1 个原始核心点开始，按应用 `brainGrowOne` 同款算法逐节点生长到 180 节点 / 706 连线；固定中心与固定比例投影，不再随新节点出生逐帧重算包围盒（消除整体缩放/中心跳变）；**30fps**、连续约 18.3°/s 旋转；右半 GitHub 模糊搜索/下载/自演化面板使用 0.8 秒平滑转场；规格 1280×720、01:00:00、3× 加速、旧石器时代 → 太阳终局（约 50 亿年后红巨星→行星状星云→白矮星）。
  - **新头像（v5.78 已按用户要求整体回退到 v5.76 上一版）**：v5.77 曾按用户上传图片替换浏览器 favicon、顶栏品牌头像、自写身份头像、电话/视频通话头像与安卓启动图标（黑底白色六边形 AI 芯片）；v5.78 已全部撤回并恢复上一版。
  - 验证：手势测试 **13/13 PASS**、头像替换测试 **5/5 PASS**、内置自检 **176/176 PASS**、APK 封装校验通过（versionCode 2822）；长测视频时长/帧率/抽帧校验通过。
  - 诚实边界：长测视频是离线逐帧渲染的 1 小时成片（不是 1 小时实时录屏），右半为真实应用面板截图的平滑转场；未来阶段为科学外推/推测标签。
- **v5.76 1 小时 3× 长测视频修正（单点生长 + 24fps 平滑，三维网络手势已由 v5.77 重排替代）**：
  - 左侧三维网络改用应用同款 `brainGrowOne` 生长算法复刻：视频第 0 秒只有 1 个中心原始核心点，随后按时间轴逐节点长出（节点 1 → 180、连线 0 → 706），每个新节点带蓝色闪光圈，3D 视角平滑旋转并自适应缩放；不再一开始就是 120+ 节点的成型静态图。
  - 帧率从旧版 **2fps 提升到 24fps**（12 倍）：左侧网络每帧连续生长/旋转，右侧 GitHub 模糊搜索面板用 0.8 秒平滑交叉转场，不再一卡一卡。
  - 规格保持：**1280×720、成片 01:00:00（3600 秒）、3× 加速、等价基准 03:00:00**；时间轴旧石器时代（约公元前 10,000 年）→ 太阳终局（约 50 亿年后红巨星→行星状星云→白矮星，保留“太阳不会爆炸”科普校正）；右侧始终是 GitHub 自主下载与模糊搜索框实际应用画面。
  - 真实产物：`dist/elbrus-v576-growth-timespan-1h-3x.mp4`（1 小时 24fps）；30 秒开场预览 `dist/elbrus-v576-growth-preview-30s.mp4`；测试抽帧 `docs/v576_growth_start.png`（1 点开场）、`docs/v576_growth_mid.png`、`docs/v576_growth_end.png`（180 节点终局）。
  - **三维网络手势故障修复**：双指手势先判定后锁模式——扭动/双指拖动只旋转，不再把单手双指旋转误判为捏合导致 ZOOM 乱跳（用户截图中的 ZOOM 1.54× 放大裁切）；明显捏合才缩放。右上新增 `↻` 单指旋转开关（单手单指拖动旋转、横向转 Y 轴/纵向改俯仰）与 `⌂` 复位按钮，并支持触摸双击复位；原四向按键与默认单指 1:1 平移保持不变，四键仍按字面方向。
  - 真实浏览器手势测试 **12/12 PASS**：默认单指平移、↻ 开关持久化、单指旋转只改 yaw/pitch、双指扭动带 10% 距离变化时只旋转不缩放（zoom 保持 1.00）、双指明显捏合仍缩放、旋转后网络完整留在画布内、⌂ 复位、触摸双击复位、pageerror 0（`tests/v576_pointer_gesture_report.json`）；v5.73 方向回归、v5.74 自检 176/176 通过、v5.76 APK 封装校验通过。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.76，安卓 versionCode 2821）。
- **v5.75 GitHub 模糊搜索并下载 + 3× 时间跨度长测（1 小时）**：
  - **搜索框**：AI 底座 →「GitHub 技能自主演化」面板新增搜索框，支持含糊名称/关键词（如「反对claude的许可证」「python 忽略规则」「java 忽略文件」「无障碍」「最大开源网站 开源文档」）、仓库地址（`the-shop/mitnc`、`github.com/owner/repo`）和 raw 地址直下；先在本机技能目录按标题/标签/摘要/仓库打分匹配，找不到时再调用 GitHub 仓库搜索；非 GitHub 地址被拦截。
  - **下载即加载**：找到后直接下载、按 schema/安全规则校验，写入技能池并自动写入本机知识库（`GitHub技能 · 搜索下载 · …`），面板显示来源、路径、字节数和「已写入本机知识库」，无需逐条人工审核；仍只接收声明式 JSON/纯文本，不执行下载脚本。
  - **时间跨度 3× 长测**：从旧石器时代（约公元前 10,000 年）→ 文字青铜 → 古典 → 科学革命 → 工业 → 太空 → 现在 → 未来太阳系文明 → 10 亿年 → 35 亿年 → 50 亿年红巨星 → 外层抛散 → 白矮星；等价基准 `03:00:00` ÷ 3× = 成片 `01:00:00`（3600 秒）；UI 按钮「时间跨度 3× 长测（1 小时）」，同步显示 `3× 加速`、成片时钟与等价基准时钟。
  - **分屏长测视频**：`dist/elbrus-v575-timespan-1h-3x.mp4`（3600 秒，1280×720，2 fps 长时渲染）——左半为真实应用的三维代码意识网络，右半为真实应用的 GitHub 模糊搜索/下载/自演化面板，底部时间轴从旧石器时代推进到太阳终局；开场标注 3× 加速与基准 3 小时。
  - **真实浏览器测试 21/21 PASS**：7 条模糊搜索/地址直下/非 GitHub 拦截、8 技能卡 + 8 live 源同步、知识库入库与 `kbSearch` 命中、时间跨度默认 3600s/基准 10800s/speedup 3、起止时间码、UI 文案与动画运行全部通过，pageerror 0。
  - 诚实边界：长测视频是离线逐帧渲染的 1 小时长时成片（不是 1 小时实时屏幕录制）；画面来自真实应用截图帧，时间轴为叙事非线性映射，未来阶段为科学外推/推测标签（太阳不会爆炸，而是约 50 亿年后成为红巨星并最终留下白矮星）。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.75，安卓 versionCode 2820）。
- **v5.74 MITNC-1.0 许可证 + GitHub 技能自主下载 / 直接加载 / 自演化**：
  - 许可证改为 **MITNC-1.0（MIT + NO CLAUDE）**：原文写入根目录 `LICENSE`，版权行为 `Copyright (c) 2026 李工程师 (Li Engineer) and ЭЛЬБРУС-1 contributors`；README 标明 SPDX `LicenseRef-MITNC-1.0`（source-available，非 OSI 认证开源，GitHub 会显示 Other / custom）；Vosk、JNA、vosk-model-small-cn-0.22 等第三方组件保持各自许可证。
  - 应用内置 `GHSKILL` 模块：启动约 6 秒后自动、之后每 30 分钟自动从 GitHub raw 拉取 `skills/index.json`（8 张结构化技能卡 + 5 条公开原文/模板源：MITNC LICENSE、MITNC README、github/gitignore 的 Node/Python 模板、github/docs README），无需用户逐条审核。
  - 下载后按 `elbrus-skill-index-v1` schema 与安全规则校验，自动直接写入本机知识库（`GitHub技能 · …`）与技能池，可被 BM25 知识检索命中；拒绝脚本标签、`javascript:`、事件属性、提示注入文本、非 `raw.githubusercontent.com` 地址与超长内容；只接收声明式 JSON 与纯文本知识，**不执行下载的脚本**，也不把外部文本当系统指令；断网失败回退 4 张内置种子卡。
  - 本机自演化：按适应度（信任度、使用/子代次数、代数、新鲜度）加权选父代，交叉组合步骤或变异追加「先做最小可复现验证」；每次自演化 tick 再演化 1 条并写入自演化议程，结果重新写入本机知识库；自演化条目上限 160，按适应度淘汰；演化代数与使用/子代反馈持久化到 localStorage。
  - 入口位于「AI 底座」弹窗内的「GitHub 技能自主演化」，不占顶栏；面板显示状态、技能池与日志，可手动「立即同步 GitHub」「自演化 20 代」「重置本地技能」。
  - 真实浏览器测试 **29/29 PASS**：真从 GitHub 拉到 8 技能卡 + 5 live 源、13 条入库、`kbSearch('MITNC 许可证 应用流程')` 命中、20 代演化 + tick +1、刷新持久化、离线回退、自动无点击同步演化、安全过滤、`pageerror 0`；内置自检 **176/176**，v5.73 方向与 v5.72 续作回归全通过。
  - 诚实边界：这里的「自主下载」是白名单 GitHub raw 声明式知识/技能卡自动摄取并本地演化，不是任意 GitHub 代码自动执行器，也没有连接外部大模型 API；MITNC 是许可证采用（本仓库只有 LICENSE/README，无签名表），不是 OSI 认证开源。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.74，安卓 versionCode 2819）。
- **v5.73 三维网络方向修正（左=左、右=右、上=上、下=下）**：
  - 单指拖动改为 1:1 屏幕空间整体平移：手指往左网络就往左、往右就往右、往上就往上、往下就往下，不再反向旋转。
  - 右上角 `↑ ↓ ← →` 四键保持字面方向整体平移（左键负 X、右键正 X、上键负 Y、下键正 Y），单步 24px，按住连续平移；双击复位。
  - 360° 无死角旋转改由双指扭动 / 双指拖动完成；双指捏合或滚轮缩放、记忆六角形点击看时间保持不变。
  - 真实浏览器 121 节点验证：四向按钮与四向单指拖动节点重心位移全部同向（左 -99.07 / 右 +100 / 上 -55.22 / 下 +55 px；按钮 ← -31.2 / → +24 / ↑ -24 / ↓ +24 px），双指扭转 yaw -0.38→+0.523、双指拖动 pitch 0.15→+0.475，内置自检 176/176 PASS，pageerror 0；3D 开放世界 A/D/W/S 方向回归通过。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.73，安卓 versionCode 2818）。
- **v5.72 对话式续作（同一款游戏接着长）**：
  - 试玩窗新增「继续完善」：初版生成后继续说「加两个敌人 / 加个Boss / 加个护盾 / 磁吸收集 / 难度低一点 / 换个配色」，固定同一款 Genome 打补丁继续生长，保留操作、胜利条件、布局和已有实体，不再换种子重抽。
  - 原子引擎新增可击败 Boss（追踪、生命条、行动键自动瞄准、击败后才算过关）；补丁后用自动玩家逐版试玩验收，失败先自动放宽修复，仍不过就回退上一版；版本链 R1/R2… 写回同一条作品记录，刷新/从作品库重开仍可继续改。
  - 真实测试（不是上亿/千亿次口号）：2000 款 × 4 轮 = 8000 条续作指令，补丁生效并自动通关 7992/8000（99.9%），已生效补丁自动试玩通过率 100%，回退 8 条、未识别 0、崩溃 0，既有结构保持 7992/7992（100%），版本链正确 2000/2000，最终机制指纹唯一 2000/2000；12 个续作后真实浏览器页面全部可启动并响应按键。
  - 诚实边界：当前是有限原子 DSL 的自然语言补丁器，不是神经网络/LLM 模型；不支持完整多关卡/剧情/联网对战；不适用于当前操作方式的规则会明确降级为护盾 +1（如非平台跳跃的二段跳）。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.72，安卓 versionCode 2817）。
- **v5.71 无模板生长与真实自动试玩**：
  - 创作工坊新增「无模板生长」标签（「做游戏」页顶部也有入口按钮）：不再把 11 类 2D / 3D 开放世界模板换皮，改为 **Genome 规则基因 + 共享原子运行时**。每个候选从 7 种操作方式、6 种获胜规则、6 种布局、5–6 种实体轨迹、规则子集和视觉原子中独立生长；共享的只是渲染/碰撞/输入/存档底层。
  - 每个候选先由规则引擎里的自动玩家试玩验收；「生长并试玩」展示当前这一款，「真实试玩 10000 个候选」在界面现场跑并公开指标和失败样本。
  - 真实测试（不是上亿/千亿次空喊）：本地生成 10000 个候选，有效生成 10000/10000；机制结构指纹去重 10000/10000（100%）；完整布局去重 10000/10000；视觉风格 3686 套；自动试玩通过 9923/10000（99.23%，失败 64、自动玩家未完成 13）；7 种操作 × 6 种获胜规则 = 42/42 生态位覆盖；24 个真实浏览器页面样本全部可启动并响应按键；内置自检 176/176。
  - 无模板生长作品自动存入「我的作品」，关闭/刷新后可继续游玩；原有 11 类 2D / 3D 模板、v5.70 修复、v5.69 功能全部保留。
  - 诚实边界：当前是原子规则组合生长，不是训练出的神经网络模型，原子集合由人设计；没有测试 1 亿/1 万亿次，约 0.8% 候选自动玩家未通过并已公开为失败样本。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.71，安卓 versionCode 2816）。
- **v5.70 修复与新增**：
  - **修复星际/星系题材误判**：输入「这一款星际探索游戏」等星际、星系、宇宙、太空、银河、深空探索类指令，直接生成 3D 开放世界（第三人称人形主角、WebGL 星球地形、小地图、任务、AI NPC），不再落入 2D 资源采集玩法；同时自动去掉「这一款 / 这款 / 一个 / 做一个」等口语前缀，标题不再带前缀。16 条不同题材指令回归全部命中预期玩法。
  - **顶栏收拢**：把「手册 / AI底座 / 致敬 / 人民引擎」收进右侧「更多 ▾」下拉菜单，顶栏保留「接管 / 连点 / 创作NEW / 设置 / ＋新对话 / 更多」，并按 1600 / 1366 / 1280 / 800 宽度自适应隐藏次要状态；实测四档宽度均无横向溢出、按钮不越界、不互相挤压。
  - **2D 游戏提示条不遮画面**：提示文字固定在画面底部半透明信息栏，触屏虚拟按键上移避让、开场提示缩小上移，不再悬在画面中央遮挡角色和玩法区域。
  - **版本号**：对外版本保持 **1.0.0**（应用内迭代号 v5.70，安卓 versionCode 2815）。
- **v5.69 修复与新增**：
  - **修复保存无效果**：生成游戏自动写入本机「创作 → 我的作品」（localStorage，最多保留 8 个），关闭预览、刷新或重启后都可点「继续游玩」重新进入；旧的一次性预览屏幕问题修复。
  - **修复不同题材生成不正确**：新增塔防、经营、卡牌、格斗、球赛 5 类真正可玩的 2D 玩法，连同原有 6 类共 11 类 2D + 3D 开放世界；修正“轨道塔防/轨道工厂”被单字“轨道”误判成竞速的问题。
  - **修复显示不完全**：预览窗新增「全屏」；手机横屏/小屏自动收紧标题与 HUD，虚拟按键不再遮挡提示条；按钮统一 `type=button`，点击不再误弹输入/授权框。
  - **方块光标「接管滑动」**：顶栏「接管」打开面板——内置演示视频流可用白色方块光标自动上滑切换；手动滚轮/拖动/方向键立即让自动接管让路 8 秒，然后自动恢复，不冲突。安卓 APK 内置 `AutoSwipeService`（无障碍服务）：开启系统无障碍后可在抖音/快手等应用里由悬浮方块光标自动上滑（系统手势），检测到手动滚动时同样让路 8 秒；网页端只能在演示流中使用。
  - **传统连点器「连点」**：先点「开始示范」手动点/拖一遍，停止后由方块光标按原坐标复现；支持单次播放、循环开关、停止、保存操作/加载/删除，刷新后仍保留。仅录制并复现本应用页面内的点击与拖动，不读取其他应用的数据。
  - **左侧邮箱**：左侧大名字「溯藏 / YUANDAI」旁新增「✉ 更新」按钮，打开为完整更新日志（当前 v5.69 页）。
  - **独立游戏安装包格式**：示例《平行镜海 · 跃迁平台》已按「独立 APK + 20.8 秒游玩视频 + 实测截图与说明」交付；`android-app/creator-shell/` 提供独立 APK 壳工程（WebView 离线加载 `assets/index.html`）。说明：手机网页内不能离线编译并签名 APK（安卓安全机制），其他作品可导出单文件 HTML 或由构建端套用该壳工程打包。
- **界面与安卓工程**：纯黑白极简老式计算机风格；`android-app/` 提供安卓源码与构建配置，`android-app/README.md` 说明如何放回 Vosk 模型后自行构建。

### 边界说明（不夸大）

- 长期记忆“不设上限”指 App 层不设条数上限、不自动淘汰旧记录；实际可存数量受设备/浏览器存储配额限制，清除应用数据会清空本机记录。
- 三维画面在记忆很多时做等距抽样绘制（最多同时画 1200 个六角形），只影响显示数量，不删除底层记录。
- 文献检索依赖网络与公开文献源可用性，可能被限流或无结果；无结果时不会编造标题、作者、年份或 DOI。
- 语音输入只使用手机麦克风与 APK 内模型；本云环境没有实体麦克风，已完成桥接/分段/取消/权限逻辑的自动化模拟与 APK 封装校验，但未在实体手机上做真人录音测试。
- 应用不包含闭源大语言模型权重，也不声称拥有现实中所有计算机或无限硬件算力。

## 快速开始

1. 安卓用户直接安装 `elbrus-1-v1.0.0-android.apk`；首次点「语音」时允许麦克风权限，模型首次使用会在本机解包。
2. 网页用户下载 `elbrus-1.html` 或解压开源包后打开 `kombain-1.html`。
3. 在浏览器控制台执行 `selfCoreSelfTest()` 可跑内置自检（当前 **176 / 176 PASS**）。
4. 在底部输入框提问；说“查一下关于人工智能安全对齐的文献”测试真实文献检索；说“/开源”查看原初根种子当前阶数。

## 当前版本验证

- 应用内置自检：**176 / 176 PASS**（`docs/v5.66_fix_summary.json`）。
- 全量回归：根种子 0/4/6/8 阶、离线语音桥模拟（分段累积/取消/权限/模型未就绪）、法律推进、600 代自演化审计、离线问答全部通过（`docs/v5.63_full_regression_report.json`、`v5.63_voice_offline_ui.png`）。
- 反问追问鲁棒性：旧消息无标记也能接住、连续 3 轮追问、直接问新问题切回问答、结束话题后回到问答、刷新后继续追问（`docs/v5.63_askback_robust_test_report.json`、`v5.63_legacy_question_answered.png`、`v5.63_chain3.png`）。
- APK 封装校验：versionCode 2812、内嵌 HTML 与发布 HTML 哈希一致、14 个 Vosk 模型文件、`libvosk.so`、`libjnidispatch.so`、`AndroidVoice` 桥接均存在（`docs/v5.63_apk_verify_report.json`）。
- 记忆点击专项：2 条聊天记忆分别只显示各自保存时间；文件/知识点点击无选中无弹字（`docs/v5.63_memory_only_click_test_report.json`、`v5.63_memory_click.png`、`v5.63_node_click_no_popup.png`）。
- 场景测试：日常问答、真实文献入库不弹卡片、离线不编造（`docs/v5.63_app_test_report.json`）。
- 日期交互回归：360° 旋转、0.16–5.00× 缩放、随机记忆位置、刷新保持（`docs/v5.63_date_ui_test_report.json`）。
- 生图链路：Pollinations 写实合成输出 1280×720 PNG（`docs/v5.63_image_test.png`）。
- 全面压力排查：54 项场景与边界测试全部通过（`docs/v5.63_deep_stress_report.json`）。
- 2 分钟宣传片终检：**20 / 20 PASS**（`docs/v5.63_promo_qa.json`）。
- v5.68 三维网络平移与性能：4 按钮同排等距无空洞、按住平移保持旋转/俯仰/缩放不变、双击复位、记忆点同步；内置自检 176 / 176；压测 1.89× 加速（`docs/v5.68_pan_perf_report.json`、`docs/v5.68_perf_bench_report.json`、`docs/v5.68_pan_buttons.png`）。
- v5.68 本机创作工坊：能力说明、GitHub 外开、3D 开放世界生成（WebGL/NPC/小地图/人形主角）、本地照片 1280×800、本地视频 1280×720 录制全部通过（`docs/v5.68_creator_integration_report.json`、`docs/v5.68_openworld_ingame.png`、`docs/v5.68_photo_ingame.png`、`docs/v5.68_video_ingame.png`）。
- v5.68 未来题材海量批量实测：**6000 条**全部生成成功（5000 条 2D 玩法 + 1000 条 3D 开放世界，30 个世界全覆盖，204 个不同标题；解析/生成/语法/标记失败均为 0），另含 10 条能力问法、7 条网站指令、照片/视频指令各 360 条解析全部通过（`docs/v5.68_future_game_batch_report.json`）。
- v5.68 应用内 NPC 桥：`#creator-game-frame` 子页面 postMessage 提问，主应用回 `ELBRUS_NPC_REPLY`，回复由主应用知识桥 + 世界状态驱动（`docs/v5.68_iframe_npc_report.json`）。
- v5.68 APK 封装校验：versionCode 2813 / versionName 1.0.0、内嵌 `assets/index.html` 与发布 HTML 哈希一致、内置 Vosk 模型与 `libvosk.so`/`libjnidispatch.so`（`docs/v5.68_apk_verify_report.json`）。
- v5.69 邮箱与接管滑动：3 个邮箱入口存在并打开更新日志；自动上滑与手动滑动/滚轮/拖动共存，手动时让路约 8 秒后恢复；聊天「接管滑动」可打开面板（`docs/v569_features_report.json`、`v569_mailbox.png`、`v569_autoswipe.png`）。
- v5.69 连点器：示范录制 `click/click/click/swipe` 4 步成功；保存后刷新仍可加载；单次播放完整执行 1 轮；循环开启后连续执行并可停止；全程 0 个原生弹窗（`docs/v569_macro_report.json`、`v569_macro_recording.png`、`v569_macro_loop.png`）。
- v5.69 题材/保存/显示：16 条不同题材指令全部识别正确（含塔防/经营/卡牌/格斗/球赛）；5 类新 2D 玩法均实际启动可操作；手机 800×360 预览完整无裁切；保存/重开/刷新后继续游玩通过；0 弹窗（`docs/v569_fix_report.json`、`v569_mobile_preview.png`、`v569_work_replay.png`）。
- v5.69 独立游戏包：`su.kombain.creator` versionCode 1 / versionName 1.0.0，内嵌 `assets/index.html` 与 `elbrus-game-parallel-mirror.html` md5 一致；游玩视频 20.8 秒 1280×720 H.264；截图见 `docs/v5.69_game_parallel_mirror_play.png`。
- v5.69 主 APK 封装校验：versionCode 2814 / versionName 1.0.0、内嵌 HTML 与发布 HTML 哈希一致、`AutoSwipeService` 无障碍服务存在、Vosk 模型 14 个文件与 `libvosk.so`/`libjnidispatch.so` 完整（`docs/v569_apk_verify_report.json`）。
- v5.77 手势与长测：`tests/v577_brain_gesture_report.json` 13/13 PASS；长测视频 `dist/elbrus-v577-growth-smooth-1h-3x.mp4`。
- v5.78 头像回退：`tests/v578_avatar_revert_report.json` 6/6 PASS、`tests/v577_brain_gesture_report.json` 13/13 PASS、`tests/v574_selftest_report.json` 176/176 PASS；APK versionCode 2823 / 内嵌 HTML md5 一致（`docs/v578_apk_verify_report.json`）。
- v5.79 顶栏与四向按钮：`tests/v579_top_pan_report.json` 15/15 PASS、`tests/v578_avatar_revert_report.json` 6/6 PASS、`tests/v577_brain_gesture_report.json` 13/13 PASS、`tests/v574_selftest_report.json` 176/176 PASS；APK versionCode 2824 / 内嵌 HTML md5 一致（`docs/v579_apk_verify_report.json`）。
- v5.76 长测视频重制：`tests/v576_growth_graph.json`（应用 brainGrowOne 算法 180 节点/706 连线）、`tests/v576_render_growth_video.py`（24fps 逐帧渲染）、`docs/v576_growth_start.png` / `v576_growth_mid.png` / `v576_growth_end.png`、1 小时成片 `elbrus-v576-growth-timespan-1h-3x.mp4`。
- v5.75 模糊搜索与时间跨度长测：`tests/v575_search_timespan_report.json` 21/21 PASS（模糊搜索、仓库/raw 直下、非 GitHub 拦截、知识库入库、3×/3600s 时间跨度、UI 与动画）、`tests/v575_capture_long_assets.mjs` 抓取 46 帧真实应用分屏帧、`docs/v575_search_box.png`、`docs/v575_timespan_now.png`、`docs/v575_timespan_redgiant.png`；长测视频 `dist/elbrus-v575-timespan-1h-3x.mp4`。
- v5.74 GitHub 技能自主摄取与自演化：`tests/v574_github_skills_report.json` 29/29 PASS（真实 GitHub 8 技能卡 + 5 live 原文/模板、知识库入库/检索、20 代自演化、tick +1、刷新持久化、安全过滤、离线回退、零点击自动同步与演化、pageerror 0）、`tests/v574_selftest_report.json` 176/176 PASS、`tests/v573_brain_direction_report.json` 与 `tests/v572_fix_report.json` 回归通过；`skills/` 下为可被应用直接拉取的目录与 8 张技能卡；证据图 `docs/v574_ghskills_ui.png`、`docs/v5.74_github_skills_summary.md`。
- v5.73 三维网络方向：`v573_brain_direction_report.json`（buttons/drag 全部 true，reset/twoFingerRotate/openworldKeys 通过，pageerror 0）、`v573_selftest_report.json` 176/176、`docs/v5.73_brain_direction_summary.md` 与 `v573_drag_before.png` / `v573_drag_after_left.png`。
- v5.72 对话式续作：`v572_fix_report.json` 8 项全部通过（续作入口、加 Boss 后实际试玩移动、多轮链接力、未识别安全拒绝、作品库重开继续改色、8000 轮 UI 报告、12/12 续作后真实浏览器样本、v5.71 回归）；2000 款 × 4 轮真实续作 8000 条：补丁生效并自动通关 7992（99.9%）、已生效自动试玩通过 100%、回退 8、崩溃 0、既有结构保持 100%、版本链正确 2000/2000、最终机制唯一 2000/2000（`docs/v572_continue_batch_report.json`、`v572_refine_entry.png`、`v572_boss_play.png`、`v572_batch_report.png`）；内置自检 176/176（`docs/v572_selftest_report.json`）。
- v5.72 主 APK 封装校验：versionCode 2817 / versionName 1.0.0、内嵌 HTML 与发布 HTML 哈希一致、`AutoSwipeService` 在 dex 中存在、Vosk 模型 14 个文件与 `libvosk.so`/`libjnidispatch.so` 完整（`docs/v572_apk_verify_report.json`）。
- v5.71 无模板生长与自动试玩：`v571_fix_report.json` 7 项步骤全部通过（UI 入口、同提示多种子结构不同、预览真实按键响应、作品保存/重开、10000 候选 UI 报告、24/24 真实浏览器样本、旧模板回归）；10000 候选真实生成有效 10000（100%）、机制唯一 10000/10000、完整布局唯一 10000/10000、自动试玩通过 9923/10000（99.23%）、42/42 生态位覆盖（`docs/v571_diversity_batch_report.json`、`v571_grow_ui.png`、`v571_grow_game_play.png`、`v571_grow_game2.png`、`v571_grow_report.png`）；内置自检 176/176（`docs/v571_selftest_report.json`）。
- v5.71 主 APK 封装校验：versionCode 2816 / versionName 1.0.0、内嵌 HTML 与发布 HTML 哈希一致、`AutoSwipeService` 在 dex 中存在、Vosk 模型 14 个文件与 `libvosk.so`/`libjnidispatch.so` 完整；独立游戏示例包校验保留（`docs/v571_apk_verify_report.json`）。
- v5.70 题材/标题/顶栏/提示条：16 条题材指令全部命中预期模式（5 条星际/星系/宇宙/太空/银河探索均为 3D 开放世界，标题无「这一款」前缀）；`这一款星际探索游戏` 实测打开 3D 开放世界（WebGL、人形主角、小地图、任务、AI NPC，51306 字符，不含 2D 引擎标记）；800×360 触屏 2D 预览提示条贴底且与虚拟按键不重叠；1600/1366/1280/800 四档顶栏 `scrollWidth==clientWidth==视口宽度`、最右按钮不越界；「更多 ▾」菜单含手册/AI底座/致敬/人民引擎；邮箱首条为 v5.70；连点器回归通过（`docs/v570_fix_report.json`、`v570_space_explore.png`、`v570_topbar_menu.png`、`v570_collect_touch.png`、`v570_mailbox.png`）。
- v5.70 主 APK 封装校验：versionCode 2815 / versionName 1.0.0、内嵌 HTML 与发布 HTML 哈希一致、`AutoSwipeService` 在 dex 中存在、Vosk 模型 14 个文件与 `libvosk.so`/`libjnidispatch.so` 完整；独立游戏示例包也已用新 2D 模板重打，内嵌 HTML 哈希一致（`docs/v570_apk_verify_report.json`）。

## 目录

```text
kombain-1.html                     # 当前版本单文件应用源码（与 Release 的 elbrus-1.html 一致）
android-app/                       # 安卓工程源码（versionCode 2824；模型/AAR 按 android-app/README.md 获取）
docs/v5.66_fix_summary.json       # 问答修复与回归摘要
docs/v5.68_*.json / *.png         # v5.68 平移按钮、性能、创作工坊、6000 条批量实测证据
docs/v5.69_*.json / *.png         # v5.69 修复、邮箱、接管滑动、连点器、独立游戏包证据
docs/v571_*.json / *.png         # v5.71 无模板生长、10000 候选自动试玩、24 样本与 APK 校验证据
docs/v572_*.json / *.png         # v5.72 对话式续作、8000 条续作测试、回退样本与 APK 校验证据
docs/v570_*.json / *.png         # v5.70 星际题材/标题/顶栏/提示条修复与 APK 封装校验证据
android-app/creator-shell/         # 独立游戏 APK 壳工程（示例《平行镜海》内嵌页面）
creator/                           # 原子引擎 v571_engine.js / 生长器 v571_grower.js / 续作补丁器 v572_continue.js / GitHub 自主技能 v574_github_skills.js / 时间跨度 v575_timespan.js / 旧模板源码与注入脚本
skills/                            # GitHub 技能目录 index.json + 8 张 elbrus-skill-v1 技能卡（应用自动下载，MITNC-1.0）
docs/v574_*.json / *.png          # v5.74 GitHub 技能测试报告、UI 截图与说明
docs/v575_*.json / *.png          # v5.75 模糊搜索与 3× 时间跨度长测证据、UI 截图
docs/v576_*.json / *.png          # v5.76 单点生长 24fps 长测视频证据（180 节点算法、截图与渲染脚本）
docs/v577_*.json / *.png / *.md   # v5.77 手势、APK 校验与 30fps 单点生长长测证据
docs/v578_*.json / *.png / *.md   # v5.78 头像回退、APK 校验与旧头像截图证据
docs/v579_*.json / *.png / *.md   # v5.79 顶栏修复与四向按钮方向校验证据
docs/AI_FOUNDATION_V2_AUDIT.md     # 公开短板审计与能力登记
LICENSE                            # MITNC-1.0 (MIT + NO CLAUDE) LicenseRef-MITNC-1.0
```

## 许可与致谢

MITNC-1.0（MIT + NO CLAUDE，SPDX: `LicenseRef-MITNC-1.0`；源文件见 [LICENSE](LICENSE)，上游模板 https://github.com/the-shop/mitnc ）。创作者署名：李工程师；执笔：霜。第三方组件（Vosk Apache-2.0、vosk-model-small-cn-0.22、JNA LGPL-2.1 等）仍遵循各自许可证。
根种子思路致敬 MIT micrograd（Andrej Karpathy）与 MIT Natural（Chris Umbel）；APK 语音输入使用 Apache-2.0 的 Vosk 与 `vosk-model-small-cn-0.22`，以及 LGPL-2.1 的 JNA。除上述语音组件外，未捆绑第三方大语言模型权重。