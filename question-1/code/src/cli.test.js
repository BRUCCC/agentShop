const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRequest, run } = require("../skills/agent-shop/scripts/agent-shop");
const { loadToolSkills } = require("./skills");

test("外部命令默认走 agent 渠道，加购请求不会变成下单", () => {
  const quote = buildRequest(["quote", "--item", "P001:2", "--item", "P002"], { SHOP_BASE_URL: "http://shop.test/" });
  assert.equal(quote.method, "POST");
  assert.equal(quote.url, "http://shop.test/api/quotes");
  assert.deepEqual(quote.body, {
    channel: "agent",
    items: [
      { product_id: "P001", quantity: 2 },
      { product_id: "P002", quantity: 1 },
    ],
  });

  const created = buildRequest(["cart", "create"]);
  assert.equal(created.url, "http://localhost:3000/api/carts");
  assert.deepEqual(created.body, { channel: "agent" });

  const updated = buildRequest(["cart", "set", "cart_1", "--product", "P001", "--quantity", "0"]);
  assert.equal(updated.method, "PUT");
  assert.equal(updated.url, "http://localhost:3000/api/carts/cart_1/items");
  assert.deepEqual(updated.body, { product_id: "P001", quantity: 0 });
  assert.equal(updated.url.includes("checkout"), false);
});

test("搜索只在指定有货时带 in_stock，基地址优先用参数", () => {
  const search = buildRequest(["search", "--q", "耳机", "--limit", "8"], { SHOP_URL: "http://from-env" });
  assert.equal(search.url, "http://from-env/api/products?q=%E8%80%B3%E6%9C%BA&limit=8");
  const stocked = buildRequest(["search", "--in-stock", "--base-url", "http://other"], {});
  assert.equal(stocked.url, "http://other/api/products?in_stock=1");
});

test("缺参数和下单范围会在发出请求前被拒绝", () => {
  assert.throws(() => buildRequest(["quote"]), /--item/);
  assert.throws(() => buildRequest(["cart", "set", "cart_1", "--product", "P001"]), /--quantity/);
  assert.throws(() => buildRequest(["checkout"]), /cart_id/);
  const checkout = buildRequest(["checkout", "cart_1", "--product", "P001"]);
  assert.equal(checkout.url, "http://localhost:3000/api/carts/cart_1/checkout");
  assert.deepEqual(checkout.body, { product_ids: ["P001"] });
});

test("命令把接口 JSON 原样打出，失败时不改写金额", async () => {
  const seen = [];
  const output = [];
  const code = await run(["quote", "--item", "P010:1", "--channel", "human"], {
    env: {},
    stdout: (text) => output.push(text),
    stderr: () => {},
    fetch: async (url, options) => {
      seen.push({ url, options });
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ total: 100, channel: "human" }),
      };
    },
  });
  assert.equal(code, 0);
  assert.equal(seen[0].url, "http://localhost:3000/api/quotes");
  assert.deepEqual(JSON.parse(seen[0].options.body), {
    channel: "human",
    items: [{ product_id: "P010", quantity: 1 }],
  });
  assert.equal(JSON.parse(output.join("")).total, 100);
});

test("页内工具 skill 仍被对话服务读取，对外技能不会混进去", () => {
  const tools = loadToolSkills().map((skill) => skill.tool);
  assert.deepEqual(tools, ["recommend", "search_products", "get_product", "quote", "update_cart", "create_handoff", "place_order"]);
});
