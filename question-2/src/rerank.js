import { contentTokens } from "./text.js";

// 精排是 Cross-encoder，不是再做一次向量检索。
// 每一对 [问题, 候选正文] 单独过一次模型，候选之间互不可见。
// 不下载本地权重。服务地址和密钥只从环境变量读，仓库里不写死 key。
export async function rerank(query, candidates, limit) {
  const scored = [];
  for (const candidate of candidates) {
    const pair = [query, candidate.text];
    const score = await crossEncoder(pair);
    scored.push({ ...candidate, rerank_score: score });
  }
  scored.sort((left, right) => right.rerank_score - left.rerank_score);
  return scored.slice(0, limit);
}

async function crossEncoder(pair) {
  if (!process.env.RERANK_URL) return demoLogit(pair);
  return requestModel(pair);
}

// 一次请求只送一对。[0] 是问题，[1] 是这一条候选正文。
async function requestModel([query, passage]) {
  const headers = { "content-type": "application/json" };
  if (process.env.RERANK_API_KEY) headers.authorization = `Bearer ${process.env.RERANK_API_KEY}`;
  const response = await fetch(process.env.RERANK_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: process.env.RERANK_MODEL || "bge-reranker-v2-m3",
      query,
      documents: [passage],
    }),
  });
  if (!response.ok) throw new Error(`精排模型调用失败: ${response.status}`);
  const body = await response.json();
  const score = body.results?.[0]?.relevance_score ?? body.scores?.[0] ?? body.score;
  if (typeof score !== "number") throw new Error("精排模型没有返回分数");
  return score;
}

// 没配 RERANK_URL 时用词重合度代替 logit，demo 才能在不下载模型的情况下排序。
// 接上 Cross-encoder 之后，crossEncoder 不会再进这个函数。
function demoLogit([query, passage]) {
  const queryTokens = new Set(contentTokens(query));
  const passageTokens = new Set(contentTokens(passage));
  if (!queryTokens.size) return 0;
  let hit = 0;
  for (const token of queryTokens) if (passageTokens.has(token)) hit += 1;
  return hit / queryTokens.size;
}
