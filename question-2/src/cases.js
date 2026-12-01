const BASE = "viking://resources/ad-frontend";

function uri(name) {
  return `${BASE}/${name}`;
}

function one(query, high, related = []) {
  const highUris = high.map(uri);
  const relevant = [];
  for (const item of [...highUris, ...related.map(uri)]) {
    if (!relevant.includes(item)) relevant.push(item);
  }
  return { query, relevant, high_relevant: highUris };
}

export function cases() {
  return [
    one("信息流里插一条原生广告卡片，左上角广告标识和立即下载按钮怎么放", ["广告位"]),
    one("卡片在屏幕里露出一半并停留一秒，才上报一次曝光", ["广告位"]),
    one("开屏全屏广告右上角倒计时，用户可以点跳过按钮", ["广告位"]),
    one("优惠券面额和满减门槛，领取后按钮变成已领取，倒计时结束置灰", ["转化"]),
    one("落地页首屏就要看到利益点，底部按钮滚动时一直固定", ["转化"]),
    one("留资要校验手机号，没勾选隐私协议不能提交", ["转化"], ["素材与合规"]),
    one("点击监测链接需要替换点击id和时间戳宏参数", ["监测"]),
    one("信息流图片用1280x720，视频素材控制在15秒", ["素材与合规"]),
    one("同一个广告位按实验分组展示不同卡片样式，埋点带上实验号", ["监测"]),
    one("广告必须出现广告两个字，关闭按钮要能点到，不能做假关闭", ["素材与合规"]),
    one("唤起 App 失败或者用户未安装时，要退回 H5 落地页", ["转化"]),
    one("动态创意里的标题、价格、图片用模板变量替换，缺了就用兜底文案", ["素材与合规"]),
  ];
}
