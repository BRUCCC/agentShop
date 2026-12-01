# 广告前端 RAG

这是一个给「编写广告业务前端」用的小型检索 demo，目录分层参照 [OpenViking](https://github.com/volcengine/OpenViking) 的 L0 / L1 / L2。

知识按目录存放，不把每篇正文都切成碎片。整库只有一棵树，文件夹用业务名区分：根上的 `knowledge.md` 是 L0，下面四块是 L1，分别叫广告位、转化、监测、素材与合规。每块里的 `overview.md` 是索引，同目录的其他文件是全文。索引链接都相对当前文件。

| 层 | 文件 | 用途 |
| --- | --- | --- |
| L0 | `knowledge.md`，meta 为 `level: L0` | 整库说明，决定要不要打开这套知识 |
| L1 | `广告位/`、`转化/`、`监测/`、`素材与合规/` 里的 `overview.md`，meta 为 `level: L1` | 这一块的索引，用来导航，不参与打分 |
| L2 | 同一目录里的其他 Markdown，meta 为 `level: L2` | 一篇就是一个候选。召回和精排都看这篇正文 |

向量库使用 Milvus 的 Node.js SDK `@zilliz/milvus2-sdk-node`。召回调用 `hybridSearch`：稠密向量走余弦，关键词走集合内置的 BM25 Function，两路用 `RRFRanker` 合并。这一步是 Bi-encoder，问题和正文分开编码。精排在 [`src/rerank.js`](src/rerank.js)：每个候选和问题拼成一对 `[问题, 候选正文]`，单独过一次 Cross-encoder。demo 默认召回 8 篇，精排留 3 篇。整库 L0 不进向量库。

精排服务不写进仓库。设置 `RERANK_URL` 后才会发请求，密钥放在 `RERANK_API_KEY`。两个都空着时，用词重合度代替模型分数，方便本地把流程跑通。不下载本地模型。

JS SDK 连接的是 Milvus 服务，默认 `localhost:19530`。Python 那份免安装的 Milvus Lite 没有对应的 JavaScript 接口。用 `MILVUS_URI` 改地址，用 `MILVUS_TOKEN` 填云上的令牌。

## 运行

```bash
npm install
node src/cli.js ingest
node src/cli.js search "开屏全屏广告的跳过按钮放哪"
node src/cli.js ask "写一个带广告标识的信息流卡片，并做曝光"
node src/cli.js eval
```

`search` 会同时打印召回和精排。`ask` 输出可以直接放进写代码提示词的上下文。`eval` 在内置 12 道题上统计三份结果：准确率是精排第 1 名命中相关目录的查询比例，召回率是 Recall@K，高相关命中率是前 K 条里出现高相关目录的查询比例。输出里同时给出 Precision@K。评测时把精排后的正文收成它所属的目录再打分。

也可以先看导航再读正文：

```bash
node src/cli.js ls viking://resources/ad-frontend
node src/cli.js read viking://resources/ad-frontend --layer l0
node src/cli.js read viking://resources/ad-frontend/广告位 --layer l1
node src/cli.js read viking://resources/ad-frontend/广告位/card.md
```

## 给 agent 调用

```javascript
import { AdFrontendRAG } from "./src/agent.js";

const rag = new AdFrontendRAG();
try {
  const result = await rag.retrieve("写一个留资表单，没勾选隐私协议不能提交");
  console.log(result.context);
  const metrics = await rag.evaluate();
  console.log(metrics.summary);
} finally {
  await rag.close();
}
```

`retrieve` 的返回里有四段：`l0` 是整库说明，`recalled` 是召回候选，`hits` 是精排后的正文，`context` 是拼好的文本。`toolSchema()` 给出函数调用描述。外部程序若只要 JSON，可以执行 `node src/cli.js ask --json "查询"`。

修改 `knowledge/` 之后需要重新 `node src/cli.js ingest`，检索才会用到新内容。
