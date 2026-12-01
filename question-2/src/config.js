import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const PROJECT_ROOT = root;
export const KNOWLEDGE_ROOT = path.join(root, "knowledge");
export const DATA_DIR = path.join(root, "data");

// Node SDK 连接 Milvus 服务。本地文件形式的 Milvus Lite 只有 Python 客户端。
export const MILVUS_ADDRESS = process.env.MILVUS_URI || "localhost:19530";
export const MILVUS_TOKEN = process.env.MILVUS_TOKEN || undefined;

export const COLLECTION_NAME = "ad_frontend_knowledge";
export const EMBED_DIM = 384;
export const EMBEDDER_PATH = path.join(DATA_DIR, "embedder.json");

// 正式库常先召回 20～30 个块。这里一共十几篇 L2，召回 8 篇再精排留 3 篇。
export const RECALL_K = 8;
export const TOP_K = 3;
export const RRF_K = 60;
export const EVAL_K = 3;
export const URI_SCHEME = "viking://";
