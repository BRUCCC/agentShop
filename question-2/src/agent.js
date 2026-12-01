import { access } from "node:fs/promises";
import { EMBED_DIM, EMBEDDER_PATH, EVAL_K, RECALL_K, TOP_K } from "./config.js";
import { HashingEmbedder } from "./embedder.js";
import { cases } from "./cases.js";
import { highRelHitAtK, precisionAtK, recallAtK, summarize, top1Accuracy } from "./metrics.js";
import { MilvusStore } from "./milvus.js";
import { RagFS } from "./ragfs.js";
import { Retriever } from "./retriever.js";
import { bm25Document, splitFrontmatter } from "./text.js";

export class AdFrontendRAG {
  constructor() {
    this.filesystem = new RagFS();
    this.embedder = new HashingEmbedder(EMBED_DIM, EMBEDDER_PATH);
    this.store = new MilvusStore();
    this.retriever = new Retriever(this.store, this.filesystem, this.embedder);
  }

  close() {
    return this.store.close();
  }

  async ingest() {
    const directories = this.filesystem.indexDirs();
    const chunks = directories.flatMap((directory) =>
      this.filesystem.readL2(directory).map((document) => ({
        directory,
        document,
        text: splitFrontmatter(document.content)[1],
      })),
    ).filter((chunk) => chunk.text);
    if (!chunks.length) throw new Error("知识库里没有可索引的正文");
    this.embedder.fit([this.filesystem.l0(), ...chunks.map((chunk) => chunk.text)]);
    const rows = chunks.map((chunk) => ({
      dir_uri: fit(chunk.directory.uri, 500),
      chunk_uri: fit(chunk.document.uri, 500),
      title: fit(chunk.directory.title, 250),
      name: fit(chunk.document.name, 120),
      text: fit(chunk.text, 16000),
      bm25: fit(bm25Document(chunk.text), 16000),
      dense: this.embedder.embed(chunk.text),
    }));
    await this.store.rebuild(rows);
    await this.embedder.save();
    return { collection: this.store.collection, count: rows.length, uris: rows.map((row) => row.chunk_uri) };
  }

  async retrieve(query, { topK = TOP_K, recallK = RECALL_K } = {}) {
    await this.ensureIndex();
    return this.retriever.search(query, { topK, recallK });
  }

  async evaluate(k = EVAL_K, recallK = RECALL_K) {
    await this.ensureIndex();
    const details = [];
    for (const item of cases()) {
      const result = await this.retriever.search(item.query, { topK: k, recallK: Math.max(recallK, k) });
      const retrieved = [];
      for (const hit of result.hits) {
        const uri = hit.uri.replace(/\/$/, "");
        if (!retrieved.includes(uri)) retrieved.push(uri);
      }
      const relevant = new Set(item.relevant.map((uri) => uri.replace(/\/$/, "")));
      const highRelevant = new Set(item.high_relevant.map((uri) => uri.replace(/\/$/, "")));
      details.push({
        query: item.query,
        retrieved,
        relevant: [...relevant].sort(),
        high_relevant: [...highRelevant].sort(),
        accuracy: top1Accuracy(retrieved, relevant),
        precision: precisionAtK(retrieved, relevant, k),
        recall: recallAtK(retrieved, relevant, k),
        high_rel_hit: highRelHitAtK(retrieved, highRelevant, k),
        warnings: result.warnings,
      });
    }
    return { summary: summarize(details, k), details };
  }

  toolSchema() {
    return {
      name: "search_ad_knowledge",
      description: "检索广告业务前端知识。先召回候选正文，再用问题和每段正文成对打分，返回前几段。",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "要实现的组件、交互、埋点或合规要求" },
          top_k: { type: "integer", description: "精排后保留的正文段数", default: TOP_K },
        },
        required: ["query"],
      },
    };
  }

  async ensureIndex() {
    const embedderReady = await access(EMBEDDER_PATH).then(() => true, () => false);
    if ((await this.store.exists()) && embedderReady) return;
    await this.ingest();
  }
}

function fit(text, limit) {
  return text.length <= limit ? text : text.slice(0, limit);
}
