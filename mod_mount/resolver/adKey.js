import Base from './base'

/**
 * callback 解析规则表（仅投流渠道 adKey 使用）
 *
 * 对应文档"各平台专属回传字段"，按顺序匹配，第一条命中的规则生效。
 */
const CALLBACK_RULES = [
  { host: 'wxh5', code: 'txgdt', src: (m) => m.gdt_vid || m.qz_gdt || m.callback },
  { host: 'wx',   code: null,    src: (m) => m.clue_token || m.callback },
  { host: 'wxh5', code: null,    src: (m) => m.clue_token || m.callback },
  { host: 'tt',   code: null,    src: (m) => m.clickid || m.callback },
  { host: 'tth5', code: null,    src: (m) => m.clickid || m.callback },
  { host: 'bdh5', code: null,    src: (m) => m.bd_vid || m.callback },
]

/**
 * promotion_thirdad_id 兜底规则表
 * 当 promotion_thirdad_id 为空时，按平台从备用字段取值。
 */
const PROMOTION_THIRDAD_RULES = [
  // 抖音H5：promotionid / promotion_id / adid 依次兜底
  { host: 'tth5', src: (m) => m.promotionid || m.promotion_id || m.adid },
  { host: 'tt',   src: (m) => m.promotionid || m.promotion_id || m.adid },
  // 快手H5：启动链接直接带 promotion_thirdad_id，直接取
  { host: 'ksh5', src: (m) => m.promotion_thirdad_id },
  { host: 'ks',   src: (m) => m.promotion_thirdad_id },
]

/**
 * promotion_code 额外字段规则表
 * 按 promotion_code 决定需要额外上报的字段
 */
const PROMOTION_EXTRA_FIELDS_RULES = [
  { code: 'txgdt', fields: ['third_account_id', 'third_set_id', 'third_maccount_id'] },
  { code: 'bdyx',  fields: ['third_maccount_id'] },
]

class AdKey extends Base {
  constructor(config) {
    super(config)
    this.keys = [
      'coopCode', 'ctime', 'microapp_id', 'popularizeId', 'si', 'clickid', 'callback',
      'clue_token', 'bd_vid', 'promotion_ad_id', 'promotion_thirdad_id', 'promotion_code',
      'promotion_id', 'promotionid', 'promotion_pt', 'adid',
      'gdt_vid', 'qz_gdt', 'third_account_id', 'third_set_id', 'third_maccount_id', 'source',
    ]
  }

  needResolve(queryInfo) {
    return 'coopCode' in queryInfo && queryInfo.coopCode === 'ad'
  }

  needAddParam(param, AppConfig) {
    return AppConfig.commonMountInfo.from === 'ad'
  }

  resolve(mountInfo, queryInfo, AppConfig) {
    console.log(this.TAG, 'loadCommonMountParamsFromOut 来自投流渠道')
    mountInfo = super.resolve(mountInfo, queryInfo, AppConfig)

    // promotion_thirdad_id 兜底
    if (!mountInfo.promotion_thirdad_id) {
      const thirdadRule = PROMOTION_THIRDAD_RULES.find(r => r.host === AppConfig.host)
      if (thirdadRule) mountInfo.promotion_thirdad_id = thirdadRule.src(mountInfo)
    }

    // callback 解析
    const callbackRule = CALLBACK_RULES.find(r =>
      r.host === AppConfig.host &&
      (r.code === null || r.code === mountInfo.promotion_code)
    )
    if (callbackRule) mountInfo.callback = callbackRule.src(mountInfo)

    AppConfig.commonMountInfo = mountInfo
    AppConfig.commonMountInfo.from = 'ad'
    AppConfig.commonMountInfo.osi = mountInfo.si
    AppConfig.commonMountInfo.original_source = mountInfo.source
    return mountInfo
  }

  addParam(param, AppConfig) {
    param = super.addParam(param, AppConfig)
    return Object.assign(param, {
      source: 'h5',
      coopCode: AppConfig.commonMountInfo.coopCode,
      coopMain: AppConfig.commonMountInfo.coopCode,
      coopClient: AppConfig.commonMountInfo.coopCode,
      popularizeId: AppConfig.commonMountInfo.popularizeId,
      microapp_id: AppConfig.commonMountInfo.microapp_id,
      osi: AppConfig.commonMountInfo.osi,
      si: AppConfig.commonMountInfo.si,
      callback: AppConfig.commonMountInfo.callback,
      promotion_ad_id: AppConfig.commonMountInfo.promotion_ad_id,
      promotion_thirdad_id: AppConfig.commonMountInfo.promotion_thirdad_id,
      promotion_code: AppConfig.commonMountInfo.promotion_code,
      promotion_pt: AppConfig.commonMountInfo.promotion_pt,
      ...this._extraPromotionFields(AppConfig.commonMountInfo),
    })
  }

  getMountType(AppConfig) {
    const source = AppConfig.commonMountInfo && AppConfig.commonMountInfo.original_source
    return source === 'h5_gzh' ? 'adGzhH5' : 'ad'
  }

  // 按 promotion_code 取额外字段
  _extraPromotionFields(mountInfo) {
    const rule = PROMOTION_EXTRA_FIELDS_RULES.find(r => r.code === mountInfo.promotion_code)
    if (!rule) return {}
    return rule.fields.reduce((acc, key) => { acc[key] = mountInfo[key]; return acc }, {})
  }
}

export const createAdKey = (config) => new AdKey(config)
