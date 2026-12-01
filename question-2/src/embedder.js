import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { semanticFeatures } from "./text.js";

// 不下载嵌入模型。用字符片段的哈希把文本投到固定维度，IDF 压低到处都有的说法。
export class HashingEmbedder {
  constructor(dim, filePath) {
    this.dim = dim;
    this.path = filePath;
    this.docCount = 0;
    this.idf = {};
    this.fitted = false;
  }

  fit(texts) {
    const frequency = {};
    for (const text of texts) {
      for (const feature of new Set(semanticFeatures(text))) {
        frequency[feature] = (frequency[feature] || 0) + 1;
      }
    }
    const total = Math.max(texts.length, 1);
    this.docCount = total;
    this.idf = Object.fromEntries(
      Object.entries(frequency).map(([feature, count]) => [feature, Math.log((total + 1) / (count + 1)) + 1]),
    );
    this.fitted = true;
  }

  async save() {
    await mkdir(path.dirname(this.path), { recursive: true });
    await writeFile(this.path, JSON.stringify({ dim: this.dim, doc_count: this.docCount, idf: this.idf }));
  }

  async load() {
    const payload = JSON.parse(await readFile(this.path, "utf8"));
    if (Number(payload.dim) !== this.dim) throw new Error("嵌入维度和当前配置不一致，请重新执行 ingest");
    this.docCount = Number(payload.doc_count);
    this.idf = payload.idf;
    this.fitted = true;
  }

  async loadIfNeeded() {
    if (this.fitted) return;
    await this.load();
  }

  embed(text) {
    if (!this.fitted) throw new Error("嵌入器还没有 fit 或 load");
    const vector = Array(this.dim).fill(0);
    const weights = Object.values(this.idf);
    const fallback = weights.length ? weights.reduce((sum, value) => sum + value, 0) / weights.length : 1;
    for (const feature of semanticFeatures(text)) {
      const [index, sign] = bucket(feature, this.dim);
      vector[index] += sign * (this.idf[feature] ?? fallback);
    }
    const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
    if (norm === 0) {
      vector[0] = 1;
      return vector;
    }
    return vector.map((value) => value / norm);
  }
}

function bucket(feature, dim) {
  const digest = createHash("md5").update(feature).digest();
  const index = digest.readUInt32LE(0) % dim;
  const sign = digest[4] % 2 === 0 ? 1 : -1;
  return [index, sign];
}
