import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { KNOWLEDGE_ROOT, URI_SCHEME } from "./config.js";
import { firstHeading, splitFrontmatter } from "./text.js";

const levelPattern = /^level:\s*(L[012])\s*$/m;
const briefPattern = /^brief:\s*"(.*)"\s*$/m;

export class RagFS {
  constructor(root = KNOWLEDGE_ROOT) {
    this.root = path.resolve(root);
  }

  resolve(uri) {
    if (!uri.startsWith(URI_SCHEME)) throw new Error(`URI 需要以 ${URI_SCHEME} 开头: ${uri}`);
    const relative = uri.slice(URI_SCHEME.length).replace(/^\/+|\/+$/g, "");
    const full = path.resolve(this.root, relative);
    if (full !== this.root && !full.startsWith(this.root + path.sep)) {
      throw new Error(`URI 超出知识库根目录: ${uri}`);
    }
    return full;
  }

  toUri(filePath) {
    const relative = path.relative(this.root, path.resolve(filePath)).split(path.sep).join("/");
    return URI_SCHEME + relative;
  }

  knowledgeBase() {
    const found = walk(this.root).filter((file) => path.basename(file) === "knowledge.md");
    if (found.length !== 1) throw new Error("知识库需要恰好一份 knowledge.md");
    this.layerBody(found[0], "L0");
    return path.dirname(found[0]);
  }

  l0() {
    const text = this.layerBody(path.join(this.knowledgeBase(), "knowledge.md"), "L0");
    if (!text) throw new Error("知识库缺少 L0");
    return text;
  }

  indexDirs() {
    const base = this.knowledgeBase();
    this.l0();
    const found = [];
    for (const modulePath of readdirSync(base).sort()) {
      const directory = path.join(base, modulePath);
      if (!statSync(directory).isDirectory()) continue;
      const overview = path.join(directory, "overview.md");
      if (!statSync(overview, { throwIfNoEntry: false })?.isFile()) continue;
      const l1 = this.layerBody(overview, "L1");
      const brief = this.brief(overview);
      const l2Files = this.l2Files(directory);
      const uri = this.toUri(directory);
      if (!l1 || !brief) throw new Error(`${uri} 缺少 L1 概览或 brief`);
      if (!l2Files.length) throw new Error(`${uri} 缺少 L2 全文`);
      found.push({
        uri,
        path: directory,
        title: firstHeading(l1, modulePath),
        brief,
        l1,
        l2Files,
      });
    }
    return found;
  }

  get(uri) {
    const directory = this.resolve(uri);
    const overview = path.join(directory, "overview.md");
    if (!statSync(directory).isDirectory() || !statSync(overview, { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`不是 L1 目录: ${uri}`);
    }
    const l1 = this.layerBody(overview, "L1");
    const brief = this.brief(overview);
    const l2Files = this.l2Files(directory);
    if (!l1 || !brief || !l2Files.length) throw new Error(`${uri} 缺少 L1 或 L2`);
    return {
      uri: this.toUri(directory),
      path: directory,
      title: firstHeading(l1, path.basename(directory)),
      brief,
      l1,
      l2Files,
    };
  }

  abstract(uri) {
    if (this.resolve(uri) !== this.knowledgeBase()) throw new Error("L0 只有知识库本身");
    return this.l0();
  }

  overview(uri) {
    const overview = path.join(this.resolve(uri), "overview.md");
    return this.layerBody(overview, "L1");
  }

  read(uri) {
    const file = this.resolve(uri);
    if (!statSync(file).isFile()) throw new Error(`不是文件: ${uri}`);
    return readFileSync(file, "utf8");
  }

  readL2(knowledgeDir) {
    return knowledgeDir.l2Files.map((file) => ({
      uri: this.toUri(file),
      name: path.basename(file),
      content: readFileSync(file, "utf8").trim(),
    }));
  }

  ls(uri) {
    const directory = this.resolve(uri);
    if (!statSync(directory).isDirectory()) throw new Error(`不是目录: ${uri}`);
    return readdirSync(directory)
      .filter((name) => !name.startsWith("."))
      .sort()
      .map((name) => {
        const child = path.join(directory, name);
        return { name, uri: this.toUri(child), kind: statSync(child).isDirectory() ? "dir" : "file" };
      });
  }

  l2Files(modulePath) {
    if (!statSync(modulePath, { throwIfNoEntry: false })?.isDirectory()) return [];
    const files = readdirSync(modulePath)
      .filter((name) => name.endsWith(".md") && name !== "overview.md")
      .sort()
      .map((name) => path.join(modulePath, name));
    for (const file of files) this.layerBody(file, "L2");
    return files;
  }

  brief(file) {
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return "";
    const [front] = splitFrontmatter(readFileSync(file, "utf8"));
    return front.match(briefPattern)?.[1]?.trim() || "";
  }

  layerBody(file, expected) {
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return "";
    const [front, body] = splitFrontmatter(readFileSync(file, "utf8"));
    const level = front.match(levelPattern)?.[1];
    if (level !== expected) throw new Error(`${file} 的 meta 需要标注 level: ${expected}`);
    return body.trim();
  }
}

function walk(directory) {
  const files = [];
  for (const name of readdirSync(directory)) {
    const child = path.join(directory, name);
    if (statSync(child).isDirectory()) files.push(...walk(child));
    else files.push(child);
  }
  return files;
}
