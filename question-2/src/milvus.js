import { DataType, FunctionType, MilvusClient, RRFRanker } from "@zilliz/milvus2-sdk-node";
import { COLLECTION_NAME, EMBED_DIM, MILVUS_ADDRESS, MILVUS_TOKEN, RRF_K } from "./config.js";

// 每篇 L2 一行，是召回阶段的一个候选块。精排不在 Milvus 里做。
// 稀疏向量由集合上的 BM25 Function 生成，插入时不要自己填。
export class MilvusStore {
  constructor(address = MILVUS_ADDRESS, collection = COLLECTION_NAME) {
    this.collection = collection;
    this.dim = EMBED_DIM;
    this.client = new MilvusClient({ address, token: MILVUS_TOKEN });
    this.loaded = false;
  }

  async close() {
    await this.client.closeConnection();
  }

  async exists() {
    const result = await this.client.hasCollection({ collection_name: this.collection });
    return Boolean(result.value ?? result.has_collection);
  }

  async rebuild(rows) {
    if (await this.exists()) await this.client.dropCollection({ collection_name: this.collection });
    await this.client.createCollection({
      collection_name: this.collection,
      fields: [
        { name: "id", data_type: DataType.Int64, is_primary_key: true, autoID: true },
        { name: "dir_uri", data_type: DataType.VarChar, max_length: 512 },
        { name: "chunk_uri", data_type: DataType.VarChar, max_length: 512 },
        { name: "title", data_type: DataType.VarChar, max_length: 256 },
        { name: "name", data_type: DataType.VarChar, max_length: 128 },
        { name: "text", data_type: DataType.VarChar, max_length: 16384 },
        { name: "bm25", data_type: DataType.VarChar, max_length: 16384, enable_analyzer: true, analyzer_params: { type: "standard" } },
        { name: "dense", data_type: DataType.FloatVector, dim: this.dim },
        { name: "sparse", data_type: DataType.SparseFloatVector },
      ],
      functions: [
        { name: "bm25", type: FunctionType.BM25, input_field_names: ["bm25"], output_field_names: ["sparse"], params: {} },
      ],
      index_params: [
        { field_name: "dense", index_type: "AUTOINDEX", metric_type: "COSINE" },
        { field_name: "sparse", index_type: "SPARSE_INVERTED_INDEX", metric_type: "BM25" },
      ],
    });
    if (rows.length) await this.client.insert({ collection_name: this.collection, data: rows });
    await this.load();
  }

  async load() {
    await this.client.loadCollection({ collection_name: this.collection });
    this.loaded = true;
  }

  // Bi-encoder 加 BM25。问题和正文各自编码，只产出候选，不在这里做精排。
  async recall(denseVector, bm25Text, limit) {
    await this.ensureLoaded();
    const result = await this.client.hybridSearch({
      collection_name: this.collection,
      data: [
        { data: [denseVector], anns_field: "dense", metric_type: "COSINE", limit },
        { data: bm25Text, anns_field: "sparse", metric_type: "BM25", limit },
      ],
      rerank: RRFRanker(RRF_K),
      limit,
      output_fields: ["dir_uri", "chunk_uri", "title", "name", "text"],
    });
    return unwrap(result);
  }

  async ensureLoaded() {
    if (!this.loaded) await this.load();
  }
}

function unwrap(result) {
  const status = result.status;
  if (status && status.error_code && status.error_code !== "Success" && status.error_code !== 0) {
    throw new Error(status.reason || "Milvus 检索失败");
  }
  const rows = Array.isArray(result.results) ? result.results : [];
  return rows.map((hit) => ({
    id: hit.id,
    score: Number(hit.score ?? hit.distance ?? 0),
    dir_uri: hit.dir_uri || "",
    chunk_uri: hit.chunk_uri || "",
    title: hit.title || "",
    name: hit.name || "",
    text: hit.text || "",
  }));
}
