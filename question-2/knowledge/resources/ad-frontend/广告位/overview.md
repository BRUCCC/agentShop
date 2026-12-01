---
level: L1
directory: viking://resources/ad-frontend/广告位/
brief: "信息流原生卡片：左上角放广告标识，主按钮是立即下载。卡片在屏幕里露出一半并停留一秒，才上报一次曝光。开屏全屏广告右上角放倒计时，用户可以点跳过按钮。"
---

# 广告位

信息流卡片和开屏是两块展示位。卡片像内容，但广告身份要单独标出来。开屏盖住首屏，必须能倒计时，也能跳过。

## 快速导航

- [card.md](card.md)：卡片布局、广告标识位置和点击区域
- [exposure.md](exposure.md)：露出一半、停留一秒、只上报一次曝光
- [banner.md](banner.md)：倒计时、跳过按钮热区和自动关闭

[card.md](card.md) 另指向 [../素材与合规/compliance.md](../素材与合规/compliance.md) 和 [../素材与合规/creative.md](../素材与合规/creative.md)。[exposure.md](exposure.md) 另指向 [../监测/events.md](../监测/events.md) 和 [../监测/experiment.md](../监测/experiment.md)。[banner.md](banner.md) 另指向 [../转化/deeplink.md](../转化/deeplink.md) 和 [../监测/macros.md](../监测/macros.md)。

## 要点

- 广告标识放在封面左上角，文案使用「广告」，不要塞进标题里。
- 立即下载是主按钮。整卡点击和按钮点击上报同一次点击，关闭操作除外。
- 曝光不是渲染出来就算。卡片露出一半并停留一秒，同一次展示只上报一次。
- 开屏右上角同时放倒计时和跳过按钮。默认 5 秒，结束自动关闭。
- 跳过按钮热区不小于 44 像素。点跳过不是点击广告。
