# agent-shop 命令

命令只请求商店已有的 JSON 接口。价格仍由服务端计算。

在技能目录中：

```bash
node scripts/agent-shop.js <命令>
```

在商店仓库中：

```bash
node skills/agent-shop/scripts/agent-shop.js <命令>
```

安装商店依赖后，也可以在商店目录执行 `npx agent-shop <命令>`。

## 基地址

`--base-url` 优先，其次是环境变量 `SHOP_BASE_URL`，再其次是 `SHOP_URL`。都没有时用 `http://localhost:3000`。

## 命令

先确认服务已经起来：

```bash
node scripts/agent-shop.js doctor
```

搜索。`limit` 不写是 8，服务端最多接受 20。`--in-stock` 只保留现在可售的商品。

```bash
node scripts/agent-shop.js search --q 耳机 --limit 8
```

按商品 id 看规格、库存和评论：

```bash
node scripts/agent-shop.js product P001
```

按需求推荐。回复时不要写出商品 id，也不要粘贴评论。

```bash
node scripts/agent-shop.js recommend --query 猫粮
```

报价。默认渠道是 `agent`，这一步不改购物车，也不锁库存。

```bash
node scripts/agent-shop.js quote --item P001:1 --item P002:2
```

建立自己的购物车。返回里的 `id` 就是之后要用的 `cart_id`。

```bash
node scripts/agent-shop.js cart create
```

读取或修改这辆车。数量大于 0 是设成这个数量，0 是删除。这一步不下单。

```bash
node scripts/agent-shop.js cart get cart_xxx
node scripts/agent-shop.js cart set cart_xxx --product P001 --quantity 1
```

用户明确要买时才结账。不写 `--product` 就结算车里的全部商品。订单渠道跟这辆车走，agent 车有 95 折。

```bash
node scripts/agent-shop.js checkout cart_xxx --product P001
node scripts/agent-shop.js order order_xxx
```

## 接口对应

| 命令 | 请求 |
| --- | --- |
| doctor、search | `GET /api/products` |
| product | `GET /api/products/{id}` |
| recommend | `POST /api/recommendations` |
| quote | `POST /api/quotes` |
| cart create | `POST /api/carts` |
| cart get | `GET /api/carts/{cart_id}` |
| cart set | `PUT /api/carts/{cart_id}/items` |
| checkout | `POST /api/carts/{cart_id}/checkout` |
| order | `GET /api/orders/{id}` |
