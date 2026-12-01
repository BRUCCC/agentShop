---
level: L0
directory: viking://resources/ad-frontend/
---

# 广告前端知识库

广告前端知识库分成四块：广告位、转化、监测、素材与合规。先打开对应目录的索引，再读同目录里的全文。

## 快速导航

- [广告位](广告位/overview.md)：信息流卡片、开屏、广告标识和曝光
- [转化](转化/overview.md)：优惠券、落地页、留资和唤端
- [监测](监测/overview.md)：曝光点击转化事件、监测宏和实验号
- [素材与合规](素材与合规/overview.md)：素材规格、动态创意、广告两个字和关闭按钮

## 文档之间

| 从 | 到 | 为什么连 |
| --- | --- | --- |
| [广告位/card.md](广告位/card.md) | [素材与合规/compliance.md](素材与合规/compliance.md)、[素材与合规/creative.md](素材与合规/creative.md)、[广告位/exposure.md](广告位/exposure.md) | 标识、素材、曝光是同一张卡片的三件事 |
| [广告位/exposure.md](广告位/exposure.md) | [监测/events.md](监测/events.md)、[监测/experiment.md](监测/experiment.md) | 曝光时机决定 impression，实验号附在同一次上报 |
| [广告位/banner.md](广告位/banner.md) | [素材与合规/compliance.md](素材与合规/compliance.md)、[转化/deeplink.md](转化/deeplink.md)、[监测/macros.md](监测/macros.md) | 跳过不是点击；点素材才唤端并替换 clickId |
| [转化/coupon.md](转化/coupon.md) | [转化/landing.md](转化/landing.md)、[监测/events.md](监测/events.md) | 领券按钮和落地页主按钮共用状态，成功后记 claim |
| [转化/landing.md](转化/landing.md) | [转化/form.md](转化/form.md)、[转化/deeplink.md](转化/deeplink.md) | 表单接在利益点后面；唤端失败退回这一页 |
| [转化/form.md](转化/form.md) | [监测/events.md](监测/events.md) | 提交成功记 lead，事件里不放手机号 |
| [监测/events.md](监测/events.md) | [监测/macros.md](监测/macros.md) | 同一次 clickId 从事件继续进监测链接 |
