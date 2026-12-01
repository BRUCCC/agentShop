// 中文没有空格。先按广告术语切开，剩下的交给 Intl.Segmenter，
// 再用空格拼回，Milvus 的标准分析器才能按词做 BM25。

const DOMAIN_WORDS = [
  "信息流", "原生广告", "广告标识", "广告卡片", "立即下载", "开屏", "倒计时", "跳过按钮",
  "优惠券", "满减", "已领取", "落地页", "利益点", "留资", "手机号", "隐私协议", "隐私政策",
  "监测链接", "宏参数", "时间戳", "点击id", "动态创意", "模板变量", "兜底文案", "实验号",
  "分组号", "假关闭", "关闭按钮", "唤端", "深链", "未安装", "1280x720", "15秒", "曝光埋点",
].sort((a, b) => b.length - a.length);

const STOPWORDS = new Set([
  "的", "了", "和", "与", "或", "在", "是", "要", "才", "并", "及", "对", "把", "被", "从",
  "用", "将", "就", "都", "也", "还", "不", "没", "一个", "进行", "以及", "需要", "可以",
  "我们", "如果", "如何", "怎么", "什么",
]);

const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
const cjkRun = /[\u4e00-\u9fff]+/g;

export function splitFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, "");
  if (!normalized.startsWith("---")) return ["", normalized.trim()];
  const lines = normalized.split(/\r?\n/);
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i].trim() === "---") {
      return [lines.slice(0, i + 1).join("\n"), lines.slice(i + 1).join("\n").trim()];
    }
  }
  return ["", normalized.trim()];
}

export function firstHeading(body, fallback) {
  for (const line of body.split(/\r?\n/)) {
    const stripped = line.trim();
    if (stripped.startsWith("# ")) return stripped.slice(2).trim();
  }
  return fallback;
}

export function contentTokens(text) {
  const tokens = [];
  let index = 0;
  while (index < text.length) {
    const domain = DOMAIN_WORDS.find((word) => text.startsWith(word, index));
    if (domain) {
      pushToken(tokens, domain);
      index += domain.length;
      continue;
    }
    let end = index + 1;
    while (end < text.length && !DOMAIN_WORDS.some((word) => text.startsWith(word, end))) end += 1;
    for (const part of segmenter.segment(text.slice(index, end))) {
      if (part.isWordLike) pushToken(tokens, part.segment);
    }
    index = end;
  }
  return tokens;
}

function pushToken(tokens, raw) {
  const word = raw.trim().toLowerCase();
  if (!word || STOPWORDS.has(word) || !/[\p{L}\p{N}]/u.test(word)) return;
  if (word.length < 2 && !/^[\x00-\x7f]+$/.test(word)) return;
  tokens.push(word);
}

export function bm25Document(text) {
  return contentTokens(text).join(" ");
}

export function semanticFeatures(text) {
  const features = contentTokens(text);
  for (const segment of text.match(cjkRun) || []) {
    for (const size of [2, 3]) {
      if (segment.length < size) continue;
      for (let start = 0; start <= segment.length - size; start += 1) {
        features.push(segment.slice(start, start + size));
      }
    }
  }
  return features;
}
