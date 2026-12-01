---
level: L1
directory: viking://resources/ad-frontend/监测/
brief: "点击监测链接发出前要替换点击id和时间戳宏参数。同一个广告位按实验分组展示不同卡片样式，曝光和点击埋点带上实验号。"
---

# 监测

事件、监测链接和实验号要能对上同一次展示。事件名只有三套。宏没有替换干净就不要发出。实验改变样式，不改变广告身份。

## 快速导航

- [events.md](events.md)：impression、click、conversion 的公共字段
- [macros.md](macros.md)：点击监测链接上的点击id、时间戳和其他宏参数
- [experiment.md](experiment.md)：分组号、样式变体，以及埋点里的实验号

[events.md](events.md) 指向 [../广告位/exposure.md](../广告位/exposure.md)、[../转化/form.md](../转化/form.md)、[../转化/coupon.md](../转化/coupon.md)，并和同目录的 [macros.md](macros.md) 互链。[experiment.md](experiment.md) 指向 [../广告位/card.md](../广告位/card.md) 和 [../广告位/exposure.md](../广告位/exposure.md)。

## 要点

- 事件名只用 impression、click、conversion。每条带 campaignId、adId、creativeId、slotId、requestId。
- 点击监测链接里的宏参数在发请求前替换。点击id 和时间戳必换。没替换干净不要发出。
- 分组号决定卡片样式。曝光和点击都带实验号、分组号。没有实验时省略这两个字段。
- 样式变体可以换按钮颜色和布局，不能换掉广告标识。
