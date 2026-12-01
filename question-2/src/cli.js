import { AdFrontendRAG } from "./agent.js";
import { EVAL_K, RECALL_K, TOP_K } from "./config.js";
import { RagFS } from "./ragfs.js";

const [command, ...rest] = process.argv.slice(2);
const filesystemOnly = command === "ls" || command === "read";
const rag = filesystemOnly ? null : new AdFrontendRAG();
const filesystem = filesystemOnly ? new RagFS() : rag.filesystem;

try {
  if (command === "ingest") {
    const report = await rag.ingest();
    console.log(`已索引 ${report.count} 篇正文到集合 ${report.collection}`);
    for (const uri of report.uris) console.log(`  ${uri}`);
  } else if (command === "search") {
    const args = readQuery(rest);
    console.log(formatSearch(await rag.retrieve(args.query, { topK: args.topK, recallK: args.recallK })));
  } else if (command === "ask") {
    const args = readQuery(rest);
    const result = await rag.retrieve(args.query, { topK: args.topK, recallK: args.recallK });
    console.log(args.json ? JSON.stringify(result, null, 2) : result.context);
  } else if (command === "eval") {
    const k = numberFlag(rest, "--k", EVAL_K);
    const report = await rag.evaluate(k);
    console.log(rest.includes("--json") ? JSON.stringify(report, null, 2) : formatEval(report));
  } else if (command === "ls") {
    for (const entry of filesystem.ls(rest[0] || "viking://resources/ad-frontend")) {
      console.log(`${entry.kind.padEnd(4)}  ${entry.name}`);
    }
  } else if (command === "read") {
    const uri = rest.find((item) => !item.startsWith("--"));
    const layer = flagValue(rest, "--layer") || "raw";
    if (layer === "l0") console.log(filesystem.abstract(uri));
    else if (layer === "l1") console.log(filesystem.overview(uri));
    else console.log(filesystem.read(uri));
  } else {
    console.log(`用法:
  node src/cli.js ingest
  node src/cli.js search "开屏全屏广告的跳过按钮放哪"
  node src/cli.js ask "写一个带广告标识的信息流卡片"
  node src/cli.js eval
  node src/cli.js ls viking://resources/ad-frontend
  node src/cli.js read viking://resources/ad-frontend --layer l0`);
    process.exitCode = command ? 1 : 0;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await rag?.close();
}

function readQuery(argv) {
  const query = argv.find((item) => !item.startsWith("--"));
  if (!query) throw new Error("缺少查询");
  return { query, topK: numberFlag(argv, "--top-k", TOP_K), recallK: numberFlag(argv, "--recall-k", RECALL_K), json: argv.includes("--json") };
}

function numberFlag(argv, name, fallback) {
  const value = flagValue(argv, name);
  return value == null ? fallback : Number(value);
}

function flagValue(argv, name) {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : null;
}

function formatSearch(result) {
  const lines = [`查询：${result.query}`, "", "召回（Bi-encoder + BM25）"];
  if (!result.recalled.length) lines.push("  无候选");
  result.recalled.forEach((hit, index) => lines.push(`  ${index + 1}. ${hit.score.toFixed(4)}  ${hit.name}  ${hit.dir_uri}`));
  lines.push("", "精排（Cross-encoder：每对 [问题, 候选正文] 单独打分）");
  if (!result.hits.length) lines.push("  无结果");
  result.hits.forEach((hit, index) => {
    const score = hit.rerank_score == null ? "召回顺序" : hit.rerank_score.toFixed(4);
    lines.push(`  ${index + 1}. ${score}  ${hit.name}`, `     ${hit.chunk_uri}`);
  });
  for (const warning of result.warnings) lines.push(`注意：${warning}`);
  return lines.join("\n");
}

function formatEval(report) {
  const summary = report.summary;
  const lines = [
    `评测查询 ${summary.queries} 条，K=${summary.k}`,
    `准确率: ${summary.accuracy.toFixed(3)}`,
    `召回率 Recall@${summary.k}: ${summary.recall.toFixed(3)}`,
    `高相关命中率: ${summary.high_rel_hit.toFixed(3)}`,
    `Precision@${summary.k}: ${summary.precision.toFixed(3)}`,
    "",
  ];
  for (const row of report.details) {
    const mark = row.high_rel_hit ? "命中" : "未命中";
    const ranked = row.retrieved.map((uri) => uri.replace(/\/$/, "").split("/").at(-1)).join(" > ") || "无";
    const expected = row.high_relevant.map((uri) => uri.split("/").at(-1)).join(", ");
    lines.push(`[${mark}] ${row.query}`, `  精排: ${ranked}`, `  高相关: ${expected}  准确率=${row.accuracy.toFixed(0)}  召回率=${row.recall.toFixed(2)}`);
  }
  return lines.join("\n");
}
