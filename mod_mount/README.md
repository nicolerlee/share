# channel-mount 渠道参数解析公共模块

## 使用方式

将整个 `channel-mount` 目录拷贝到项目中，然后创建一个入口文件，注入项目差异配置。

### h5_yingshi

```js
// src/sdk/modules/mount/getMountConfig.js
import { createMountConfig } from './channel-mount/getMountConfig'

export const getMountConfig = createMountConfig({
  extraInitKey: 'eid',
  getXMid: (info) => info.mid,
  getXEid: (info) => info.eid,
})
```

### h5_novel

```js
// src/modules/mod_mount/getMountConfig.js
import { createMountConfig } from './channel-mount/getMountConfig'

export const getMountConfig = createMountConfig({
  extraInitKey: 'num',
  getXMid: (info) => info.cartoon_id,
  getXEid: (info) => info.num,
})
```

## 差异配置说明

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `extraInitKey` | 初始化时额外从 queryInfo 取出的字段 | 无 |
| `getXMid` | 返回上报参数 x_mid 的值 | `info => info.mid` |
| `getXEid` | 返回上报参数 x_eid 的值 | `info => info.eid` |

## mountParams.js — 参数构建工具

除了解析，公共模块还提供四个纯函数用于各接口的渠道参数构建，各项目在自己的请求层调用。

### 普通接口（play/episode/profile/payment）

对应 yingshi `makeAdParam` / novel `baseADRequestParams`：

```js
// h5_yingshi ajax.js
import { buildCommonParams } from './channel-mount/mountParams'

const adParam = buildCommonParams(appConfig, url, params, {
  createOrderUrl: appConfig.createOrder,
  ttH5LoginUrl: appConfig.ttH5Login,
  paymentUrl: appConfig.payment,
  doudiSi: appConfig.doudiSi,
})
```

### 下单接口（createOrder）

```js
import { buildOrderPathParams, buildEntranceParam, buildPromotionParam } from './channel-mount/mountParams'

const addMountReportParams = (p) => getMountConfig.addMountParams(p, appConfig)

// path 层
const pathParams = buildOrderPathParams(appConfig, addMountReportParams)

// entrance 字段
const { entrance } = buildEntranceParam(
  appConfig,
  { mid, eid, cm_id, ce_id, ctime, retention },  // 媒体参数
  { pay_page, is_vip_policy, ... },               // 各项目额外字段
  addMountReportParams,
  objToString,  // 各项目自己的 obj→querystring 工具
)

// promotion 字段（橙星推不传）
let promotion = null
if (appConfig.commonMountInfo.from !== 'appfun') {
  promotion = buildPromotionParam(appConfig)
}
```

## 同步规则

- `channel-mount` 目录内的文件不要在各项目里直接修改
- 有 bug 或新需求，在 `shared/channel-mount` 里改好后，手动同步到各项目
- 每次同步在 commit message 里注明 `[channel-mount] 同步 vx.x`，方便追踪
