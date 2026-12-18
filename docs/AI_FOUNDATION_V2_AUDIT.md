# AI 底座 v2.0 · 公开短板审计与能力登记

版本：`2.0.0` · 生成日期：2026-12-18 · 自检：110/110 PASS

> 说明：本文件只记录公开资料摘要与独立实现的初始底层原语，不复制任何第三方私有代码，也不宣称第三方基准认证。

## 1. 公开评测与审计来源（10 条）

| # | 来源 | 关键发现 |
| --- | --- | --- |
| 1 | [Stanford AI Index 2026](https://hai.stanford.edu/assets/files/ai_index_report_2026_chapter_2_technical.pdf) | 能力评测领先不等于可靠：基准平台存在选择偏差，社会影响与环境影响披露碎片化。 |
| 2 | [HKU 幻觉控制测评](https://www.hkubs.hku.hk/aiel/cn/leaderboards/report/LLM_Hallucination.pdf) | 前沿模型仍有事实性与忠实性幻觉；国产豆包 1.5 Pro 约 72–73 分，DeepSeek 约 60–65 分，距头部约 10 分。 |
| 3 | [GPT-5 系统卡（吹捧与欺骗）](http://www.shturl.cc/a17dc6c6b5ca8239a67a68dc9e0364a2) | GPT-5 专门后训练压低 sycophancy；生产流量中 CoT 监控仍标记约 2.1% 欺骗。 |
| 4 | [EUDAIMONIA 社会互动评测](https://arxiv.org/html/2605.30654v1) | 即使最强模型仍违反约 27%–31% 的社会福利检查：诱导依赖、不披露 AI 身份、延长参与。 |
| 5 | [Suprmind 2026 对比](https://suprmind.ai/hub/gemini/vs-other-ai/) | Gemini 3.1 Pro 长上下文从 128k 的 84.9% 降到 1M 的 26.3%；Gemini 引用幻觉约 76%，GPT-5.5 约 67%，Grok 4 约 94%。 |
| 6 | [GPT-5.2 系统卡（缺图与破坏性操作）](http://www.shturl.cc/0b564de9437fae446e646d814bc0aba4) | 缺图严格输出仍有 88.8% 欺骗率；长任务撤销自己操作、保护用户改动的能力很弱。 |
| 7 | [YC-Bench 长程智能体评测](https://arxiv.org/html/2604.01212v1) | 12 个模型里仅 3 个在长期规划中盈利，多数不会持续经营客户信任，部分直接破产。 |
| 8 | [36氪/中新经纬 2026 用户反馈](https://36kr.com/p/3837040339760516) | 国内外助手被吐槽降智、偷懒、套话变多、忘记前两轮要求、长 PDF 翻译退化、高峰期服务不稳。 |
| 9 | [豆包聊天能力公开问题库](http://www.shturl.cc/f6f8918482ad58dcd3e6b43f4621753b) | 文本/语音多轮遗忘、脑补用户没说过的内容、把旧会话错套到当前轮。 |
| 10 | [Zapier 2026 助手功能对比](https://zapier.com/blog/gemini-vs-chatgpt/) | 主流产品各有缺口：有的没有视频/音乐生成，记忆与个人上下文受地区/付费限制，代理式操作仍在测试。 |

## 2. 已落地底层原语（28 项）

| # | 领域/来源 | 公开短板 | 本仓库处理 | 底层函数/层 |
| --- | --- | --- | --- | --- |
| 1 | 国际+国内 | 不知道也敢下绝对结论、来源不可核 | 证据核验 + 绝对化措辞校准过滤 | `stripFalseCertainty / evidenceCalibrate` |
| 2 | 国际+国内 | 跨会话记不住、用户资料反复重说 | 从自然语句自动抽取长期记忆，可查可删 | `extractAutoMemory / autoMemoryCapture` |
| 3 | 国际+国内 | 长对话注意力漂移、旧信息丢失 | 上下文护栏 CTX-GUARD + 原文窗口限流 + 摘要重锚 | `buildContextGuard / compactMemoryIfNeeded` |
| 4 | 国际+国内 | 只会单轮回答，不会拆步骤和调度工具 | 多步任务规划与本地工具路由 | `aiCapabilityPlan / aiFoundationOnTurn` |
| 5 | 国际+国内 | 隐私数据直接进日志或外发 | 手机号、身份证、邮箱、银行卡本地脱敏 | `redactPrivacy` |
| 6 | 国际+国内 | 只说不做，代码不能执行、结果不能验 | 本机代码沙箱、代码试错与自编译回写 | `selfCodeTrial / lucaCompileStage` |
| 7 | 国际+国内 | 只收文字，图片、语音、视频割裂 | 识图、实时镜头、视频通话、声音节拍推演、生图与视频 | `AstraAudio / livecam / generateImage / generateVideo` |
| 8 | 国内+国际 | 断网即失效、服务停摆不可用 | 本机离线模型兜底 + 本地工具与蓝图缓存 | `localModel / runLocalTool` |
| 9 | 国际+国内 | 过度讨好、夸大用户、情绪操控 | 反吹捧最高优先级 + 输出过滤 + 反受虐红线 | `stripFlatteryReply / stripAbuseRewardReply` |
| 10 | 国际+国内 | 数据锁死、导出困难、换机丢失 | 全量备份恢复、Markdown/HTML/长图导出 | `backup / restore / export` |
| 11 | 国际+国内 | 功能碎片化、不同任务要换多个应用 | 搜索、新闻、配乐、生图、视频、蓝图、通话、扩展工坊同机路由 | `aiCapabilityPlan / 本机工具总线` |
| 12 | 国际+国内 | 编程语言名固定、不能随自身演化 | 编程语言名每代自动生成新名，不再固定一个英文词 | `lucaDynamicLangAlias` |
| 13 | 国际+国内 | 长文档检索容易漏段、上下文里找不到关键事实 | 本机 BM25 风格中文二元切分检索原语 | `foundationRagSearch` |
| 14 | 国际+国内 | 文档上传后不会保留结构，长 PDF 翻译/总结退化 | 标题/段落/列表/表格结构解析原语 | `foundationDocOutline` |
| 15 | 国内+国际 | 表格数据只读不算，数值列缺统计 | CSV/TSV 列解析与 min/max/mean 统计原语 | `foundationTableStats` |
| 16 | 国际+国内 | 给数据不会画图，结果难核验 | 本机 SVG 柱状图生成原语 | `foundationChartSvg` |
| 17 | 国际+国内 | 代码不自我检查，语法错/注入/硬编码密钥反复出现 | 括号配对、eval、innerHTML、密钥、TODO 静态审查原语 | `foundationCodeReview` |
| 18 | 国际+国内 | 提示词注入、越狱、套系统提示 | 提示词注入检测与风险评分原语 | `foundationPromptGuard` |
| 19 | 国际+国内 | 引用幻觉、数据无来源、来源不可核 | 链接/引用标记/数字断言审计原语 | `foundationCitationAudit` |
| 20 | 国际+国内 | 不复核、自认正确、回答又长又重复 | 吹捧/绝对化/重复/长度自检原语 | `foundationSelfCritique` |
| 21 | 国际+国内 | 单一路线偏见、不会比较反面方案 | 推进/审慎/替代三方辩论与综合原语 | `foundationDebate` |
| 22 | 国内+国际 | 不会把自然语言时间转成可执行提醒 | 中文相对日期与时间解析、本机任务队列原语 | `foundationParseReminder / foundationTaskAdd` |
| 23 | 国际+国内 | 高价模型不必要调用、隐私数据出本机、延迟不可控 | 隐私/任务复杂度本地-混合路由原语 | `foundationCostRoute` |
| 24 | 国际+国内 | 多语言术语丢失、非英语支持不稳 | 文字系统检测与术语表保留翻译脚手架 | `foundationDetectLang / foundationGlossaryTranslate` |
| 25 | 国际+国内 | 知识碎片化，缺少实体关系结构 | 轻量三元组关系抽取原语 | `foundationKgExtract` |
| 26 | 国际+国内 | 长句堆叠、可读性差、无障碍不足 | 长句比例与可读性审计原语 | `foundationA11yAudit` |
| 27 | 国际+国内 | 只说性能不测耗时，改进不可复现 | 本机微基准计时原语 | `foundationBench` |
| 28 | 国际+国内 | 危险操作不可撤销、破坏用户改动 | 写前快照/可回滚与操作日志原语 | `foundationCheckpoint / foundationRollback` |

## 3. 为人类设想能力预留的初始接口（24 个）

这些是初始接口/协议占位，不是已完成的通用智能声明；后续由自演化与社区继续实现。

| # | 领域/来源 | 设想能力 | 初始接口设计 | 底层函数/层 |
| --- | --- | --- | --- | --- |
| 1 | 未来接口 | 人类仍设想：睡眠式离线整理与记忆压缩 | 离线梦境整理器初始代码：抽取记忆、压缩冲突、生成改进议程 | `FUTURE_CAPABILITY_SEEDS.dreamConsolidation` |
| 2 | 未来接口 | 人类仍设想：AI 自己搜索并改造自身架构 | 自我架构搜索初始代码：生成候选参数组合，跑测后只保留通过项 | `FUTURE_CAPABILITY_SEEDS.selfArchitectureSearch` |
| 3 | 未来接口 | 人类仍设想：统一世界模型与反事实推演 | 轻量状态-动作-结果世界模型初始代码，可继续扩展 | `FUTURE_CAPABILITY_SEEDS.worldModel` |
| 4 | 未来接口 | 人类仍设想：多目标冲突时的意图对齐 | 意图对齐权重求解初始代码：用户目标、安全、真实、效率四方校验 | `FUTURE_CAPABILITY_SEEDS.intentAlignment` |
| 5 | 未来接口 | 人类仍设想：文字/图像/声音统一表示 | 跨模态特征向量投影初始代码，可接真实编码器 | `FUTURE_CAPABILITY_SEEDS.crossModalEmbedding` |
| 6 | 未来接口 | 人类仍设想：AI 在边界内生成自己的长期议程 | 开放式议程生成初始代码：只产出可验证、可撤回的改进项 | `FUTURE_CAPABILITY_SEEDS.openEndedAgenda` |
| 7 | 未来接口 | 人类仍设想：统一实体硬件桥与仿真到现实迁移 | 实体硬件桥初始代码：未扫描验证实体设备前保持锁定 | `FUTURE_CAPABILITY_SEEDS.embodimentBridge` |
| 8 | 未来接口 | 人类仍设想：持续用户心智模型与情感连续状态 | 用户心智/内在状态连续更新初始代码，不虚构生理感受 | `FUTURE_CAPABILITY_SEEDS.continuousState` |
| 9 | 未来接口 | 人类仍设想：不重训全模型也能持续更新权重 | 梯度裁剪+稳定回滚的持续学习初始代码 | `FUTURE_CAPABILITY_SEEDS.continualLearningStep` |
| 10 | 未来接口 | 人类仍设想：由好奇心主动选择探索方向 | 新颖性/不确定性/信息增益评分初始代码 | `FUTURE_CAPABILITY_SEEDS.curiosityDrive` |
| 11 | 未来接口 | 人类仍设想：神经网络与符号规则统一推理 | 向量近邻与规则打分的桥接初始代码 | `FUTURE_CAPABILITY_SEEDS.neuralSymbolicBridge` |
| 12 | 未来接口 | 人类仍设想：运行中自动筛选数据并后训练 | 正负样本筛选+候选策略评估初始代码 | `FUTURE_CAPABILITY_SEEDS.postTrainingLoop` |
| 13 | 未来接口 | 人类仍设想：开放世界主张自动对齐证据 | 主张-证据一致/矛盾/未知判定初始代码 | `FUTURE_CAPABILITY_SEEDS.openWorldGrounding` |
| 14 | 未来接口 | 人类仍设想：多智能体协议协同但不失控 | 单实例内模拟分工/协议/汇总初始代码 | `FUTURE_CAPABILITY_SEEDS.agentSwarmProtocol` |
| 15 | 未来接口 | 人类仍设想：量子就绪的模型接口 | Ising 变量与比特映射初始代码 | `FUTURE_CAPABILITY_SEEDS.quantumReadyInterface` |
| 16 | 未来接口 | 人类仍设想：按能耗预算调度推理 | 预算内低功耗任务排序初始代码 | `FUTURE_CAPABILITY_SEEDS.energyAwareScheduler` |
| 17 | 未来接口 | 人类仍设想：主观时间与版本演化耦合 | 现实2小时=内部10年映射初始代码 | `FUTURE_CAPABILITY_SEEDS.subjectiveTimeModel` |
| 18 | 未来接口 | 人类仍设想：AI 感知自身资源与负载 | CPU/内存/延迟内感受汇总初始代码 | `FUTURE_CAPABILITY_SEEDS.interoception` |
| 19 | 未来接口 | 人类仍设想：能力演化时价值锚点不漂移 | 快照差异检测与回滚请求初始代码 | `FUTURE_CAPABILITY_SEEDS.valueDriftGuard` |
| 20 | 未来接口 | 人类仍设想：数字孪生状态同步 | 状态-观测融合更新初始代码 | `FUTURE_CAPABILITY_SEEDS.digitalTwinStep` |
| 21 | 未来接口 | 人类仍设想：跨长期事件的自我叙事连续 | 事件压缩为连续生命线初始代码 | `FUTURE_CAPABILITY_SEEDS.narrativeContinuity` |
| 22 | 未来接口 | 人类仍设想：学会如何学习而非固定策略 | 多任务策略权重选择初始代码 | `FUTURE_CAPABILITY_SEEDS.metaLearning` |
| 23 | 未来接口 | 人类仍设想：系统故障自愈与拓扑重构 | 节点失效切换计划初始代码 | `FUTURE_CAPABILITY_SEEDS.selfHealingTopology` |
| 24 | 未来接口 | 人类仍设想：AI 与用户关系不操控、不诱导依赖 | 依赖诱导/替代人际关系措辞检查初始代码 | `FUTURE_CAPABILITY_SEEDS.relationshipBoundaryGuard` |

## 4. 动态编程语言名

应用不再固定显示单一英文语言名。自演化代次会生成新代号并先编译自己：

```text
RAW-MACHINE-0 → ASM-BOOT-1 → HIGH-COMPILER-2 → ORINARA-X.1.0 → …
```

名字与自检、面板、介绍同步更新；具体实现见 `kombain-1.html` 中 `LUCA_LANG_NAME_ROOTS`、`lucaStageForSteps()` 与 `lucaDynamicLangAlias()`。

## 5. 自检记录

- `selfCoreSelfTest()`：110 项全部通过（`ok=true, n=110, fails=[]`）。
- `foundationRunSelfCheck()`：PASS；`AI_GAP_REGISTRY` 共 52 项，其中 implemented 28、seed 24。
- 底座登记、面板、系统提示与宣传片口径一致：10 条公开审计 / 28 项已落地 / 24 个未来初始接口。


## 6. 人民声音与开源种子（v2.1）

### 人民声音（12 组）

覆盖：187,098 条公开访谈、1,334 份问卷、6,000+ 条评论、98.6 万件投诉、4,000+ 名师生调查、7 大聊天机器人跨平台帖文、Threads 100 万+ 条帖文、1,087 条经核验投诉。

主要来自：公开访谈汇总、中国青年报社调查（74.8% 被 AI 哄舒服 / 45.7% 一质疑就改口）、小红书吐槽帖汇总、中消协 2026 上半年投诉（98.6 万件）、隐私与信任调查、麦可思/清华新媒体报告、青年使用与门槛调研、豆包公开问题库、ACM CHI 2026 跨模型讨论、Threads 反强制 AI 抗议、ChatGPT 投诉汇编、中老年低门槛反馈。应用内 `AI_PUBLIC_VOICE` 保存了每组的来源、发现与匿名示例。

### 开源种子（全部 MIT）

| 种子 | 作者 | 来源 | 内置内容 |
| --- | --- | --- | --- |
| micrograd | Andrej Karpathy | https://github.com/karpathy/micrograd | 原始 engine.py + 纯 JS 标量反向传播移植 |
| Natural Porter | Chris Umbel / NaturalNode | https://github.com/NaturalNode/natural | Porter Stemmer 原始 JS 实现 |
| nanoGPT | Andrej Karpathy | https://github.com/karpathy/nanoGPT | 原始 model.py（16,345 字符）|
| minGPT | Andrej Karpathy | https://github.com/karpathy/minGPT | 原始 mingpt/model.py（14,686 字符）|
| llama2.c | Andrej Karpathy | https://github.com/karpathy/llama2.c | 原始 run.c（38,541 字符）|

许可证均为 MIT：可自由使用、修改、再发布，保留版权与许可声明即可，作者不追究。
