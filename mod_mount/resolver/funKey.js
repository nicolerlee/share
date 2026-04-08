import Base from './base'

class FunKey extends Base {
  constructor(config) {
    super(config)
    this.keys = [
      'source', 'mid', 'ctime', 'entrance', 'coop_main', 'coop_expert', 'coop_client', 'coop_appid',
      'si', 'clickid', 'callback', 'clue_token', 'bd_vid', 'promotion_ad_id',
      'promotion_thirdad_id', 'promotion_code', 'promotion_id', 'promotionid', 'promotion_pt', 'adid',
    ]
  }

  needResolve(queryInfo) {
    return 'coop_client' in queryInfo && queryInfo.coop_client === 'appfun'
  }

  needAddParam(param, AppConfig) {
    return AppConfig.commonMountInfo.from === 'appfun'
  }

  resolve(mountInfo, queryInfo, AppConfig) {
    console.log(this.TAG, 'loadCommonMountParamsFromOut 来自橙星推')
    mountInfo = super.resolve(mountInfo, queryInfo, AppConfig)
    mountInfo = this.resolveCallback(mountInfo, queryInfo, AppConfig)

    AppConfig.commonMountInfo = mountInfo
    AppConfig.commonMountInfo.from = 'appfun'
    AppConfig.commonMountInfo.clicklocation = mountInfo.coop_expert ? 'share' + mountInfo.coop_expert : ''
    return mountInfo
  }

  addParam(param, AppConfig) {
    param = super.addParam(param, AppConfig)
    return Object.assign(param, {
      source: 'h5',
      entrance: AppConfig.commonMountInfo.entrance,
      coopCode: '',
      coopMain: AppConfig.commonMountInfo.coop_main,
      coopClient: AppConfig.commonMountInfo.coop_client,
      popularizeId: AppConfig.commonMountInfo.coop_expert,
      microapp_id: AppConfig.commonMountInfo.coop_appid,
      osi: '',
      clicklocation: AppConfig.commonMountInfo.clicklocation,
      si: AppConfig.commonMountInfo.si,
      callback: AppConfig.commonMountInfo.callback,
      promotion_ad_id: AppConfig.commonMountInfo.promotion_ad_id,
      promotion_thirdad_id: AppConfig.commonMountInfo.promotion_thirdad_id,
      promotion_code: AppConfig.commonMountInfo.promotion_code,
      promotion_pt: AppConfig.commonMountInfo.promotion_pt,
    })
  }
}

export const createFunKey = (config) => new FunKey(config)
