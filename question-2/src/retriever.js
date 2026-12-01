import { RECALL_K, TOP_K } from "./config.js";
import { rerank } from "./rerank.js";
import { bm25Document } from "./text.js";

// 整库 L0 不参与排序。召回看 L2 全文的向量和 BM25，精排再把问题和正文成对打分。
export class Retriever {
  constructor(store, filesystem, embedder) {
    this.store = store;
    this.filesystem = filesystem;
    this.embedder = embedder;
  }

  async search(query, { topK = TOP_K, recallK = RECALL_K } = {}) {
    query = query.trim();
    if (!query) throw new Error("查询不能为空");
    topK = Math.max(Number(topK), 1);
    recallK = Math.max(Number(recallK), topK);

    await this.embedder.loadIfNeeded();
    const denseVector = this.embedder.embed(query);
    const sparseText = bm25Document(query);
    if (!sparseText) throw new Error("查询里没有可用于检索的词");

    const recalled = await this.store.recall(denseVector, sparseText, recallK);
    const warnings = [];
    let hits = [];
    if (recalled.length) {
      try {
        hits = await rerank(query, recalled.map(toCandidate), topK);
      } catch (error) {
        warnings.push(`精排失败，已退回召回顺序: ${error.message}`);
        hits = recalled.slice(0, topK).map(toCandidate);
      }
    }

    const l0 = this.filesystem.l0();
    return {
      query,
      l0,
      recalled: recalled.map((hit) => ({
        uri: hit.chunk_uri,
        dir_uri: hit.dir_uri,
        title: hit.title,
        name: hit.name,
        score: Number(hit.score),
      })),
      hits,
      context: buildContext(query, l0, hits),
      warnings,
    };
  }
}

function toCandidate(hit) {
  return {
    uri: hit.dir_uri,
    chunk_uri: hit.chunk_uri,
    title: hit.title,
    name: hit.name,
    text: hit.text,
    recall_score: Number(hit.score),
  };
}

export function buildContext(query, l0, hits) {
  const lines = [
    `查询：${query}`,
    "知识库 L0：",
    l0,
    "",
    "以下正文按 Cross-encoder 从高到低排列。编写广告前端时，以第 1 条为实现依据。",
    "",
  ];
  if (!hits.length) {
    lines.push("没有检索到相关正文。");
    return lines.join("\n");
  }
  hits.forEach((hit, index) => {
    lines.push(`## ${index + 1}. ${hit.title} / ${hit.name}`, `模块：${hit.uri}`, hit.text, "");
  });
  return lines.join("\n").trim();
}
