---
name: agent-shop
description: >-
  用 agent-shop 命令连接 Agent-Ready 商店，搜索商品、查看规格和库存、报价、修改自己的购物车，并在用户明确要买时下单。
  外部 agent 或开发者要使用这家商店时加载。金额、库存和规格只用命令返回值。
metadata:
  author: agent-shop
  version: "1.0.0"
---

# Agent Shop

这是给外部 agent 安装的入口。页内对话用的 `shop-search`、`shop-quote` 等技能是商店进程自己的工具说明，不要安装，也不要照着它们改浏览器购物车。

## 何时使用

用户要在这家商店查商品、报价、加购或结账时使用。商店服务要已经启动。

## 怎么做

1. 先读 [references/cli.md](references/cli.md)，只运行这一份命令。
2. 确认商店能响应：`node scripts/agent-shop.js doctor`。脚本就在本技能目录里。商店仓库里的路径是 `node skills/agent-shop/scripts/agent-shop.js`。
3. 基地址用 `SHOP_BASE_URL`。没有时用 `http://localhost:3000`。
4. 报价和建购物车默认是 `agent` 渠道。调用方自己保存返回的 `cart_id`，后面的加购和下单都带上它。
5. 金额、库存和规格只使用这一次命令打印的 JSON。不要自己计算，也不要沿用上一次报价。

## 不要做

- 不要改用页内对话的 cookie 购物车。
- 不要把 `cart set` 当成下单。只有用户明确要买时才运行 `checkout`。
- 搜索不要一次取完全部商品。默认 8 笔，最多 20 笔。
- P001 和 P002 同名，加购和下单只认商品 id。
- 不要在回复里写毛利率，也不要复述密钥。
