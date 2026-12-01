#!/usr/bin/env node

const HELP = `agent-shop <命令>

外部 agent 用这些命令调用已经启动的商店。命令只转发 JSON 接口，不自己计算价格。

  doctor
  search [--q 文字] [--brand 品牌] [--category 分类] [--in-stock] [--limit 8] [--offset 0]
  product <商品id>
  recommend --query 需求 [--limit 8] [--offset 0]
  quote --item 商品id:数量 [--item ...] [--channel agent]
  cart create [--channel agent]
  cart get <cart_id>
  cart set <cart_id> --product 商品id --quantity 数量
  checkout <cart_id> [--product 商品id ...]
  order <订单id>

基地址用 --base-url，或环境变量 SHOP_BASE_URL，再否则 SHOP_URL。都没有时用 http://localhost:3000。
quote 和 cart create 的渠道默认是 agent。cart set 只改数量，不下单；数量 0 是删除。
`;

function baseUrl(flags, env) {
  const raw = flags["base-url"] || env.SHOP_BASE_URL || env.SHOP_URL || "http://localhost:3000";
  return String(raw).replace(/\/+$/, "");
}

function splitFlags(argv) {
  const positional = [];
  const flags = {};
  const repeated = [];
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      positional.push(token);
      continue;
    }
    const key = token.slice(2);
    if (!key) throw new Error("参数名是空的");
    if (key === "in-stock") {
      flags[key] = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith("--")) throw new Error(`缺少 --${key} 的值`);
    i += 1;
    if (key === "item" || key === "product") {
      repeated.push({ key, value });
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(flags, key)) throw new Error(`--${key} 只能写一次`);
    flags[key] = value;
  }
  return { positional, flags, repeated };
}

function integer(value, name, min) {
  if (!/^-?\d+$/.test(String(value))) throw new Error(`${name} 必须是整数`);
  const number = Number(value);
  if (number < min) throw new Error(`${name} 不能小于 ${min}`);
  return number;
}

function channelOf(flags) {
  const channel = flags.channel || "agent";
  if (channel !== "agent" && channel !== "human") throw new Error("渠道只能是 agent 或 human");
  return channel;
}

function knownFlags(flags, repeated, allowed) {
  const seen = new Set([...Object.keys(flags), ...repeated.map((item) => item.key)]);
  for (const key of seen) {
    if (key !== "base-url" && !allowed.includes(key)) throw new Error(`不认识 --${key}`);
  }
}

function onePositional(positional, label) {
  if (positional.length !== 1 || !positional[0]) throw new Error(`需要${label}`);
  return positional[0];
}

function parseItem(raw) {
  const index = raw.lastIndexOf(":");
  const productId = index === -1 ? raw : raw.slice(0, index);
  const quantity = index === -1 ? 1 : integer(raw.slice(index + 1), "数量", 1);
  if (!productId) throw new Error("商品 id 不能为空");
  return { product_id: productId, quantity };
}

function optionalQuery(params, flags, names) {
  for (const name of names) {
    if (flags[name] !== undefined) params.set(name, String(flags[name]));
  }
}

function buildRequest(argv, env = process.env) {
  if (!argv.length || argv[0] === "help" || argv[0] === "--help" || argv[0] === "-h") return { help: true };
  let command = argv[0];
  let start = 1;
  if (command === "cart") {
    const action = argv[1];
    if (!["create", "get", "set"].includes(action)) throw new Error("cart 后面要写 create、get 或 set");
    command = `cart ${action}`;
    start = 2;
  }
  const { positional, flags, repeated } = splitFlags(argv.slice(start));
  const base = baseUrl(flags, env);
  const request = { method: "GET", url: base, body: undefined };

  if (command === "doctor") {
    knownFlags(flags, repeated, []);
    if (positional.length) throw new Error("doctor 不接受其他参数");
    request.url = `${base}/api/products?limit=1`;
    return request;
  }
  if (command === "search") {
    knownFlags(flags, repeated, ["q", "brand", "category", "in-stock", "limit", "offset"]);
    if (positional.length) throw new Error("search 的条件要用 --q、--brand 或 --category");
    if (flags.limit !== undefined) integer(flags.limit, "limit", 1);
    if (flags.offset !== undefined) integer(flags.offset, "offset", 0);
    const params = new URLSearchParams();
    optionalQuery(params, flags, ["q", "brand", "category", "limit", "offset"]);
    if (flags["in-stock"]) params.set("in_stock", "1");
    const query = params.toString();
    request.url = `${base}/api/products${query ? `?${query}` : ""}`;
    return request;
  }
  if (command === "product") {
    knownFlags(flags, repeated, []);
    request.url = `${base}/api/products/${encodeURIComponent(onePositional(positional, "商品 id"))}`;
    return request;
  }
  if (command === "recommend") {
    knownFlags(flags, repeated, ["query", "limit", "offset"]);
    if (positional.length) throw new Error("recommend 要用 --query");
    if (!flags.query) throw new Error("recommend 需要 --query");
    if (flags.limit !== undefined) integer(flags.limit, "limit", 1);
    if (flags.offset !== undefined) integer(flags.offset, "offset", 0);
    request.method = "POST";
    request.url = `${base}/api/recommendations`;
    request.body = { query: flags.query };
    if (flags.limit !== undefined) request.body.limit = integer(flags.limit, "limit", 1);
    if (flags.offset !== undefined) request.body.offset = integer(flags.offset, "offset", 0);
    return request;
  }
  if (command === "quote") {
    knownFlags(flags, repeated, ["item", "channel"]);
    if (positional.length) throw new Error("quote 要用 --item 商品id:数量");
    const items = repeated.filter((item) => item.key === "item").map((item) => parseItem(item.value));
    if (!items.length) throw new Error("quote 至少要一个 --item");
    request.method = "POST";
    request.url = `${base}/api/quotes`;
    request.body = { channel: channelOf(flags), items };
    return request;
  }
  if (command === "cart create") {
    knownFlags(flags, repeated, ["channel"]);
    if (positional.length) throw new Error("cart create 不接受位置参数");
    request.method = "POST";
    request.url = `${base}/api/carts`;
    request.body = { channel: channelOf(flags) };
    return request;
  }
  if (command === "cart get") {
    knownFlags(flags, repeated, []);
    request.url = `${base}/api/carts/${encodeURIComponent(onePositional(positional, " cart_id"))}`;
    return request;
  }
  if (command === "cart set") {
    knownFlags(flags, repeated, ["product", "quantity"]);
    const cartId = onePositional(positional, " cart_id");
    const products = repeated.filter((item) => item.key === "product");
    if (products.length !== 1) throw new Error("cart set 需要一个 --product");
    if (flags.quantity === undefined) throw new Error("cart set 需要 --quantity");
    request.method = "PUT";
    request.url = `${base}/api/carts/${encodeURIComponent(cartId)}/items`;
    request.body = { product_id: products[0].value, quantity: integer(flags.quantity, "数量", 0) };
    return request;
  }
  if (command === "checkout") {
    knownFlags(flags, repeated, ["product"]);
    const cartId = onePositional(positional, " cart_id");
    request.method = "POST";
    request.url = `${base}/api/carts/${encodeURIComponent(cartId)}/checkout`;
    const productIds = repeated.filter((item) => item.key === "product").map((item) => item.value);
    request.body = productIds.length ? { product_ids: productIds } : {};
    return request;
  }
  if (command === "order") {
    knownFlags(flags, repeated, []);
    request.url = `${base}/api/orders/${encodeURIComponent(onePositional(positional, "订单 id"))}`;
    return request;
  }
  throw new Error(`不认识命令 ${argv[0]}`);
}

async function run(argv, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetch || fetch;
  const stdout = options.stdout || ((text) => process.stdout.write(text));
  const stderr = options.stderr || ((text) => process.stderr.write(text));
  let request;
  try {
    request = buildRequest(argv, env);
  } catch (error) {
    stderr(`${error.message}\n`);
    return 1;
  }
  if (request.help) {
    stdout(HELP);
    return 0;
  }
  try {
    const response = await fetchImpl(request.url, {
      method: request.method,
      headers: request.body ? { "content-type": "application/json" } : undefined,
      body: request.body ? JSON.stringify(request.body) : undefined,
    });
    const text = await response.text();
    let payload = {};
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch (error) {
        payload = { error: { message: text } };
      }
    }
    if (!response.ok) {
      stderr(`${payload.error?.message || text || `HTTP ${response.status}`}\n`);
      return 1;
    }
    stdout(`${JSON.stringify(payload, null, 2)}\n`);
    return 0;
  } catch (error) {
    stderr(`商店没有响应：${error.message}\n`);
    return 1;
  }
}

if (require.main === module) {
  run(process.argv.slice(2)).then((code) => process.exit(code));
}

module.exports = { HELP, buildRequest, run };
