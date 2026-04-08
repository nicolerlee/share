import Base from './base'

// TODO: 命名不准确，这里不是 resolver，职责是透传渠道参数给小程序跳转用
// 建议改名为 miniappPassthrough 或 miniappJumpParams

class H5Jump extends Base {
  constructor(config) {
    super(config)
    this.keys = [
      'source', 'coopCode', 'microapp_id', 'popularizeId', 'si', 'callback',
      'promotionid', 'promotion_ad_id', 'promotion_code', 'clickid', 'bd_vid', 'adid',
      'promotion_thirdad_id', 'promotion_pt',
      'coop_main', 'coop_client', 'entrance', 'coop_expert', 'coop_appid',
      'gdt_vid', 'qz_gdt', 'third_account_id', 'third_set_id', 'third_maccount_id',
    ]
  }

  resolve(mountInfo, queryInfo, AppConfig) {
    mountInfo = super.resolve(mountInfo, queryInfo, AppConfig)
    mountInfo.source = 'h5'
    AppConfig.h5JumpParams = mountInfo
    return mountInfo
  }
}

export const createH5Jump = (config) => new H5Jump(config)
