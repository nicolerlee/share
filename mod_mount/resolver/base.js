/**
 * 渠道参数解析基类
 *
 * 各项目拷贝 shared/channel-mount 目录后，在 getMountConfig.js 里通过 config 注入差异：
 *   - getXMid(mountInfo): 返回 x_mid 对应的字段值
 *   - getXEid(mountInfo): 返回 x_eid 对应的字段值
 */
export class Base {
  constructor(config = {}) {
    this.keys = []
    this.TAG = 'getMountConfig->>'
    // 各端 callback 字段映射，key 为 host，value 为 mountInfo 中对应的字段名
    this.callbackHostMap = {
      wx:   'clue_token',
      wxh5: 'clue_token',
      tt:   'clickid',
      tth5: 'clickid',
      bdh5: 'bd_vid',
    }
    // 注入差异配置，各项目按需覆盖
    this.config = Object.assign({
      getXMid: (info) => info.mid,
      getXEid: (info) => info.eid,
    }, config)
  }

  isTuiGuangClient(from) {
    return from === 'tuiguang'
  }

  needResolve(queryInfo) {}
  needAddParam(param, AppConfig) {}

  resolve(mountInfo, queryInfo, AppConfig) {
    for (let i = 0; i < this.keys.length; i++) {
      const key = this.keys[i]
      if (queryInfo[key] !== undefined) {
        mountInfo[key] = queryInfo[key]
      }
    }
    return mountInfo
  }

  /**
   * 根据 callbackHostMap 解析 callback，funKey/tuiguangKey 用
   */
  resolveCallback(mountInfo, queryInfo, AppConfig) {
    const field = this.callbackHostMap[AppConfig.host]
    if (field && mountInfo[field]) mountInfo.callback = mountInfo[field]
    return mountInfo
  }

  /**
   * promotion_thirdad_id 兜底逻辑
   * 当 promotion_thirdad_id 为空时，按规则表从备用字段取值
   */
  resolvePromotionThirdadId(mountInfo, AppConfig) {
    if (!mountInfo.promotion_thirdad_id) {
      const rule = PROMOTION_THIRDAD_RULES.find(r => r.host === AppConfig.host)
      if (rule) mountInfo.promotion_thirdad_id = rule.src(mountInfo)
    }
    return mountInfo
  }

  addParam(param, AppConfig) {
    Object.assign(param, {
      x_mid: this.config.getXMid(AppConfig.commonMountInfo),
      x_eid: this.config.getXEid(AppConfig.commonMountInfo),
    })
    return param
  }

  checkParam(params, AppConfig) {
    for (let p in params) {
      if (this.keys.indexOf(p) !== -1) {
        console.log(this.TAG, 'checkParamIsOK true')
        return true
      }
    }
    console.log(this.TAG, 'checkParamIsOK false')
    return false
  }

  getMountType(AppConfig) {
    return ''
  }
}

export default Base
