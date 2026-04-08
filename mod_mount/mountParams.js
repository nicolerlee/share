/**
 * 渠道参数构建工具
 *
 * 对外暴露三个纯函数，各项目在请求层调用，拿到参数后自己塞进请求：
 *
 *   buildCommonParams(AppConfig, url, params)
 *     → 普通接口（play/episode/profile/payment 等）的渠道参数，对应 yingshi makeAdParam / novel baseADRequestParams
 *
 *   buildOrderPathParams(AppConfig)
 *     → 下单接口 path 层渠道参数，对应 addCommonMountPath
 *
 *   buildEntranceParam(AppConfig, mediaParam, extraParam)
 *     → 下单接口 entrance 字段内容（返回编码前的 obj 和编码后的字符串）
 *
 *   buildPromotionParam(AppConfig)
 *     → 下单接口 promotion 字段（JSON 字符串）
 */

/**
 * 普通接口渠道参数
 *
 * @param {object} AppConfig
 * @param {string} url          当前请求的接口 URL
 * @param {object} params       当前请求的业务参数（用于兜底套餐判断）
 * @param {object} [options]
 * @param {string} [options.createOrderUrl]  下单接口 URL，命中时返回空对象
 * @param {string} [options.ttH5LoginUrl]    抖音登录接口 URL，命中时返回 { h5_login_check: '' }
 * @param {string} [options.paymentUrl]      套餐列表接口 URL，用于兜底套餐判断
 * @param {string} [options.doudiSi]         兜底套餐 si 值
 * @returns {object}
 */
export function buildCommonParams(AppConfig, url = '', params = {}, options = {}) {
  const { createOrderUrl, ttH5LoginUrl, paymentUrl, doudiSi } = options
  const mountInfo = AppConfig.commonMountInfo

  // 抖音登录接口不传渠道参数
  if (ttH5LoginUrl && url === `${ttH5LoginUrl}douyin`) return { h5_login_check: '' }
  // 下单接口不走公共渠道参数（由 buildOrderPathParams 单独处理）
  if (createOrderUrl && url === createOrderUrl) return {}

  const ctime = mountInfo.ctime ? mountInfo.ctime : Math.round(Date.now() / 1000)

  if (mountInfo.from === 'ad') {
    // 兜底套餐特殊处理
    if (paymentUrl && url === paymentUrl && params.si && params.si === doudiSi) {
      return { coop_main: 'funshion', coop_client: 'fun', si: params.si }
    }
    return {
      coop_main: mountInfo.coopCode,
      coop_client: mountInfo.coopCode,
      coop_expert: mountInfo.popularizeId,
      coop_appid: mountInfo.microapp_id,
      si: mountInfo.coopCode,
      promotion_ad_id: mountInfo.promotion_ad_id,
      promotion_code: mountInfo.promotion_code,
      promotion_thirdad_id: mountInfo.promotion_thirdad_id,
      ctime,
    }
  } else {
    return {
      coop_main: mountInfo.coop_main,
      coop_client: mountInfo.coop_client,
      coop_expert: mountInfo.coop_expert,
      coop_appid: mountInfo.coop_appid,
      ctime,
    }
  }
}

/**
 * 下单接口 path 层渠道参数
 *
 * @param {object} AppConfig
 * @param {function} addMountReportParams  getMountConfig.addMountParams 的封装，各项目传入
 * @returns {object}
 */
export function buildOrderPathParams(AppConfig, addMountReportParams) {
  const addMountInfo = addMountReportParams({})
  const result = {
    coop_client: addMountInfo.coopClient,
    coop_main: addMountInfo.coopMain,
    coop_expert: addMountInfo.popularizeId,
    coop_appid: addMountInfo.microapp_id,
  }
  // 推广计划渠道额外透传 clicklocation
  if (AppConfig.commonMountInfo.from === 'tuiguang') {
    result.clicklocation = addMountInfo.clicklocation
  }
  return result
}

/**
 * 下单接口 entrance 字段构建
 *
 * @param {object} AppConfig
 * @param {object} mediaParam               业务媒体参数，各项目自己传
 *   - mid / eid（或 cartoon_id / num）
 *   - customer_resid / customer_subresid
 *   - retention
 * @param {object} extraParam               各项目额外需要塞进 entrance 的字段
 *   - pay_page, is_vip_policy 等
 * @param {function} addMountReportParams   getMountConfig.addMountParams 的封装
 * @param {function} objToString            各项目的 obj → query string 工具函数
 * @returns {{ entranceObj: object, entrance: string }}
 */
export function buildEntranceParam(AppConfig, mediaParam, extraParam, addMountReportParams, objToString) {
  const mountInfo = AppConfig.commonMountInfo

  // 基础设备/场景参数
  let param = {
    platform: AppConfig.os,
    appname: AppConfig.systemInfo?.hostName || AppConfig.systemInfo?.host || AppConfig.systeminfo?.hostName || AppConfig.systeminfo?.host || '空',
    scene: AppConfig.scene,
    ver: AppConfig.version,
    cp: AppConfig.cp,
    ad_ok: 0,
    dev: AppConfig.os,
    ...extraParam,
  }

  // 挂载渠道参数
  if (mountInfo !== '') {
    const commonMountParams = addMountReportParams({})
    Object.assign(commonMountParams, {
      coop_code: commonMountParams.coopCode,
      coop_client: commonMountParams.coopClient,
      coop_main: commonMountParams.coopMain,
      coop_expert: commonMountParams.popularizeId,
      coop_appid: commonMountParams.microapp_id,
    })
    const entranceValidKey = [
      'source', 'coop_client', 'coop_main', 'coop_code', 'coop_expert', 'coop_appid',
      'ctime', 'si', 'osi', 'osi_expert', 'clicklocation',
      'callback', 'promotion_ad_id', 'promotion_thirdad_id', 'promotion_code', 'promotion_pt',
      ...(mountInfo.promotion_code === 'txgdt' ? ['third_account_id', 'third_set_id', 'third_maccount_id'] : []),
      ...(mountInfo.promotion_code === 'bdyx' ? ['third_maccount_id'] : []),
    ]
    const addMountInfo = {}
    entranceValidKey.forEach(key => { addMountInfo[key] = commonMountParams[key] })
    Object.assign(param, addMountInfo)
  }

  // 媒体参数（mid/eid 字段名各项目可能不同，由调用方通过 extraParam 传入）
  Object.assign(param, mediaParam)

  const entranceStr = objToString(param)
  return { entranceObj: param, entrance: encodeURIComponent(entranceStr) }
}

/**
 * 下单接口 promotion 字段构建
 *
 * @param {object} AppConfig
 * @returns {string} JSON 字符串
 */
export function buildPromotionParam(AppConfig) {
  const mountInfo = AppConfig.commonMountInfo
  let param = {}

  if (mountInfo) {
    if (mountInfo.from === 'ad' || mountInfo.from === 'not_ad') {
      param = {
        coop: mountInfo.coopCode,
        expert: mountInfo.popularizeId,
        appid: mountInfo.microapp_id,
      }
    } else if (mountInfo.from === 'appfun') {
      param = {} // 橙星推 promotion 传空
    } else if (mountInfo.from === 'tuiguang') {
      param = {
        coop: mountInfo.coop_main,
        expert: mountInfo.coop_expert,
        appid: mountInfo.coop_appid,
      }
    }
  }

  return JSON.stringify(param)
}
