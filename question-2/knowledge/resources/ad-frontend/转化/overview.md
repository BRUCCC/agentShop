---
level: L1
directory: viking://resources/ad-frontend/转化/
brief: "优惠券写面额和满减门槛，领取后按钮变成已领取，倒计时结束置灰。落地页首屏就要看到利益点，底部按钮滚动时一直固定。留资要校验手机号，没勾选隐私协议不能提交。唤起 App 失败或用户未安装时，退回 H5 落地页。"
---

# 转化

领券、落地页、留资和唤端是用户点过广告之后的路径。利益点先出现，表单和领券接在后面，唤端失败要有 H5 可退。

## 快速导航

- [coupon.md](coupon.md)：面额、满减门槛、已领取和倒计时置灰
- [landing.md](landing.md)：首屏利益点、卖点数量和底部固定按钮
- [form.md](form.md)：手机号校验、验证码、隐私协议勾选和提交中状态
- [deeplink.md](deeplink.md)：深链、超时判断和退回落地页

[coupon.md](coupon.md) 指向 [landing.md](landing.md) 和 [../监测/events.md](../监测/events.md)。[form.md](form.md) 指向 [landing.md](landing.md)。[deeplink.md](deeplink.md) 指向 [landing.md](landing.md)、[../监测/macros.md](../监测/macros.md) 和 [../广告位/banner.md](../广告位/banner.md)。

## 要点

- 优惠券主视觉写面额和满减门槛。成功后按钮变成已领取。倒计时结束置灰，文案改为「已结束」。
- 落地页首屏同时出现主视觉、一句利益点和主按钮。底部按钮 position: fixed，滚动时一直固定。
- 手机号按大陆 11 位校验。验证码 6 位。隐私协议默认不勾选，没勾选不能提交。
- 超过 1.5 秒仍停留在当前页，当作未安装或唤起失败，打开一起下发的 H5 落地页。
