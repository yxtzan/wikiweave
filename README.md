# LLM Wiki Lab · 通用知识工作台

独立学习项目，示例包括项目实录、虚构规则和 NASA 公开资料摘编。使用 Node.js 24，在仓库根目录运行命令。各标签按留存的课程和代码重建，包含此前阶段内容。建议在干净副本中用 git switch --detach 标签名 浏览历史版本，用 git switch main 返回。

| 版本 | 课程 | 验证命令 |
|---|---|---|
| [v0.1.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.1.0) | 知识编译与证据维护（下文） | `node test.mjs` |
| [v0.2.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.2.0) | [影响范围与多路召回](impact/第二课.md) | `node impact.mjs --test` |
| [v0.3.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.3.0) | [业务依赖图谱](graph/第三课.md) | `node graph.mjs --test` |
| [v0.4.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.4.0) | [规则引擎与场景模拟](simulation/第四课.md) | `node simulate.mjs --test` |
| [v0.5.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.5.0) | [对照实验与误报分析](evaluation/第五课.md) | `node evaluation/run.mjs` |
| [v0.6.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.6.0) | [模型编译与人工审核](lab/第六课.md) | `node lab/test.mjs` |
| [v0.7.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.7.0) | [本地知识工作台](工作台.md) | `node --check desk.mjs` |
| [v0.8.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.8.0) | [自主整理与撤销](第八课.md) | `node organize-test.mjs` |
| [v0.11.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.11.0) | [多知识库与冲突检查](第十一课.md) | `node desk-test.mjs --hub` |
| [v0.12.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.12.0) | 知识库首页、收件箱和预览交互 | `node desk-test.mjs --hub` |
| [v0.13.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.13.0) | 三组交互案例与九份证据 | `node desk-test.mjs --hub` |
| [v0.14.0](https://github.com/yxtzan/llm-wiki-lab/tree/v0.14.0) | [森屿书房的一天](森屿运营案例.md) · 七个关联案例 | `node study-test.mjs` |

## 启动工作台

双击启动工作台.cmd 或执行 `node hub.mjs`，打开 http://127.0.0.1:4392/ 。每个库独立保存在 .libraries 目录。联网功能调用登录的 Codex CLI，会传入当前知识库资料。旧的专项版本 v0.9、v0.10 已停用，仅留 Git 历史。

以下第一至八课沿用独立书房示例。

## 第一课 · 用一次规则变更学会 LLM Wiki

双击 [知识地图](知识地图.html)，默认打开松风室。尝试回答“2026 年 6 月 18 日我能约三小时吗？”先看每条结论下的引文，再点进普通自习室，看同一条临时通知影响了哪两页。全部场景为虚构教学数据，与栖木独立。

## 1　先把原文和理解分开

读 [预约须知](raw/S01.md)。它只说普通自习室每天两小时，没提松风室。此时问松风室能约多久，可靠的答案是资料不足。保留原文，才能在模型归纳错时追查依据。raw 下每次增加一份新编号资料，旧资料保持不动。

## 2　看模型究竟做了什么

再读 [场地目录](raw/S02.md)。它给了缺失的前提，松风室属于普通自习室。把这个分类和预约须知接起来，就能推出松风室平时每天两小时。打开 [第二次草稿](drafts/S02.json)，找到松风室的第二条事实。text 是模型的结论，refs 中的两组编号和原句分别证明房间类型和适用规则。links 让读者沿着房间找到类别，程序反向计算哪些页引用了这个类别。

这一步叫编译，即提前把跨文档得出的理解写成以后可以复用、检查、修订的页面。普通检索问答也能在提问时推断出答案。这里多做了一件事，把这次推断的结果保存下来，让下一次资料更新可以针对它做修改。代价是导入时多花计算，还得防止错误结论长期留存。

## 3　更新时先问哪些地方不该变

打开 [考试月通知](raw/S03.md)，先预测要改哪些页，再看 [更新记录](wiki/log.md) 和 [第三次草稿](drafts/S03.json)。

- 房间页补充时间范围，类别页指出该例外。否则从类别进入的人仍会以为所有房间都限两小时。
- 常规规则保留。六月结束后，按已有资料仍适用两小时。
- 签到和听雨室没有变化。不能把一间房的例外扩展到整馆。

草稿中的每个页面都是整页替换。漏写旧事实会造成丢失，所以先预览前后差异。若两个来源在相同时间、相同对象上冲突，又没有明确的替代关系，应并列记录并标注待核实。

## 4　亲手做第四次导入

在本项目的 raw 文件夹新建 S04.md，写入这条虚构通知，或直接让 Codex 代建。

> 2026年6月20日，松风室因设备维修全天暂停预约。其他场地正常开放。

在 Codex 中说“请按 llm-wiki/AGENTS.md 编译 S04，只预览，先解释哪些旧结论受影响”。以下是背后的操作，在 PowerShell 进入项目目录后执行。本机已用 Node.js 24 验证，无需安装依赖。

~~~powershell
Set-Location .
node wiki.mjs context S04
~~~

context 把新原文、已有页面和历史来源交给阅读者。小库可以全部读入。库变大后可以先检索受影响页面，再沿链接扩展。此时由 Codex 依据 [维护协议](AGENTS.md) 写 drafts/S04.json。脚本本身没有接模型接口，单独执行 context 不会生成草稿。

~~~powershell
node wiki.mjs check S04
~~~

检查原句、引用来源、链接和页面差异，不写入。人工复核三个日期，19 日适用四小时，20 日暂停，21 日仍适用四小时。若模型把整个月写成停用，即使引用完全真实，程序也可能放行。原句存在与推理正确是两项检查。

确认后告诉 Codex “把 S04 入库并巡检”，或执行以下命令。

~~~powershell
node wiki.mjs apply S04
node wiki.mjs lint
~~~

apply 保存 state.json 并生成 wiki、日志和网页。刷新网页查看结果。lint 核对来源是否变化、引用能否定位、页面与记录是否一致，还会列出待编译资料和孤立页。公共阅读区无需预约，目前没有必要硬加关联。不要手改生成页。若生成文件误改可用 node wiki.mjs build 从 state.json 重新生成。build 不会重新读懂资料或修正错误推理。

## 5　查询时分清找到证据和回答问题

~~~powershell
node wiki.mjs ask "松风室六月能预约多久"
~~~

程序按标题和连续两个字符的匹配选最多三个起点，再展开一跳正反向链接。它会打印证据。让 Codex 按维护协议回答同一个问题，比较 [示例问答](queries/示例问答.md)。关键词可能漏掉同义词，没命中时回到目录和原文核对。网页是离线浏览器，模型归纳和自然语言回答由 Codex 对话完成。

## 6　复现实验

运行 node test.mjs。它在临时空库中依次重放前三份模型草稿，检查常规规则、限定例外、其他房间不变、错误引文、失效链接、重复导入、原文改动和页面重建。它验证程序行为，不评估模型每次能否写出正确草稿。要测模型，把第四步的日期题留作验收题，先独立生成草稿，再与预期比较。
